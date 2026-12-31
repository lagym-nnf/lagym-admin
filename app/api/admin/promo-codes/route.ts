import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe/client";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Admin management of subscription discount codes. Each code is a Stripe
 * promotion code on a duration=once coupon, so it always discounts only
 * the first invoice (first month of the monthly membership — the app and
 * the checkout API restrict redemption to the monthly plan).
 *
 * Auth: admin dashboard session cookie + active admin_users row ("admin"
 * role, same as the Subscriptions page). Not callable with app Bearer
 * tokens.
 */
async function requireAdmin(): Promise<NextResponse | null> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("role, is_active")
    .eq("user_id", user.id)
    .single();

  if (!adminUser?.is_active || adminUser.role !== "admin") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  return null;
}

// List all promotion codes with their coupon details
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const result = await stripe.promotionCodes.list({ limit: 100 });

    const codes = result.data.map((promo) => ({
      id: promo.id,
      code: promo.code,
      active: promo.active,
      percentOff: promo.coupon.percent_off,
      amountOff: promo.coupon.amount_off,
      currency: promo.coupon.currency,
      duration: promo.coupon.duration,
      timesRedeemed: promo.times_redeemed,
      maxRedemptions: promo.max_redemptions,
      expiresAt: promo.expires_at,
      created: promo.created,
    }));

    return NextResponse.json({ codes });
  } catch (error) {
    console.error("Error listing promo codes:", error);
    return NextResponse.json(
      { error: "Failed to list promo codes" },
      { status: 500 }
    );
  }
}

// Create a coupon (always duration=once) and its promotion code
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const { code, percentOff, amountOff, maxRedemptions, expiresAt } =
      body as {
        code: string;
        percentOff?: number;
        amountOff?: number; // in EUR
        maxRedemptions?: number;
        expiresAt?: string; // ISO date
      };

    const trimmedCode = (code || "").trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(trimmedCode)) {
      return NextResponse.json(
        { error: "Code must be 3-30 letters, numbers, - or _" },
        { status: 400 }
      );
    }

    const hasPercent = typeof percentOff === "number" && percentOff > 0;
    const hasAmount = typeof amountOff === "number" && amountOff > 0;
    if (hasPercent === hasAmount) {
      return NextResponse.json(
        { error: "Set either a percentage or a fixed amount" },
        { status: 400 }
      );
    }
    if (hasPercent && (percentOff! > 100 || percentOff! < 1)) {
      return NextResponse.json(
        { error: "Percentage must be between 1 and 100" },
        { status: 400 }
      );
    }

    // duration=once is the whole point: the discount applies to the first
    // invoice only, every later month renews at full price.
    const coupon = await stripe.coupons.create({
      duration: "once",
      name: `${trimmedCode} – prvi mjesec`,
      ...(hasPercent
        ? { percent_off: percentOff }
        : { amount_off: Math.round(amountOff! * 100), currency: "eur" }),
    });

    try {
      const promo = await stripe.promotionCodes.create({
        coupon: coupon.id,
        code: trimmedCode,
        ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
        ...(expiresAt
          ? {
              expires_at: Math.floor(
                // End of the chosen day, not its midnight start
                (new Date(expiresAt).getTime() + 24 * 60 * 60 * 1000 - 1000) /
                  1000
              ),
            }
          : {}),
      });

      return NextResponse.json({ id: promo.id, code: promo.code });
    } catch (promoError) {
      // Don't leave an orphaned coupon behind
      await stripe.coupons.del(coupon.id).catch(() => {});
      throw promoError;
    }
  } catch (error) {
    console.error("Error creating promo code:", error);
    if (
      error instanceof Stripe.errors.StripeInvalidRequestError &&
      error.message.toLowerCase().includes("already exists")
    ) {
      return NextResponse.json(
        { error: "A code with this name already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create promo code" },
      { status: 500 }
    );
  }
}

// Activate / deactivate a promotion code
export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const { id, active } = body as { id: string; active: boolean };

    if (!id || typeof active !== "boolean") {
      return NextResponse.json(
        { error: "id and active are required" },
        { status: 400 }
      );
    }

    const promo = await stripe.promotionCodes.update(id, { active });
    return NextResponse.json({ id: promo.id, active: promo.active });
  } catch (error) {
    console.error("Error updating promo code:", error);
    return NextResponse.json(
      { error: "Failed to update promo code" },
      { status: 500 }
    );
  }
}
