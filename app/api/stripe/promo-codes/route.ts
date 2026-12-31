import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { findActivePromotionCode, isMonthlyPlan } from "@/lib/stripe/promo";

/**
 * Validate a discount code for a subscription plan before Checkout, so the
 * paywall can show immediate feedback. The subscriptions route re-validates
 * on session creation — this endpoint is UX only, not the enforcement point.
 */
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Missing or invalid authorization header" },
        { status: 401 }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const supabase = await createServiceRoleClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { code, planId } = body as { code: string; planId: string };

    if (!code || !planId) {
      return NextResponse.json(
        { error: "Code and plan ID are required" },
        { status: 400 }
      );
    }

    const { data: plan, error: planError } = await supabase
      .from("subscription_plans")
      .select("id, interval, interval_count, price")
      .eq("id", planId)
      .eq("is_active", true)
      .single();

    if (planError || !plan) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    if (!isMonthlyPlan(plan)) {
      return NextResponse.json({
        valid: false,
        message: "Kod vrijedi samo za mjesečnu članarinu.",
      });
    }

    const promo = await findActivePromotionCode(code);
    if (!promo) {
      return NextResponse.json({
        valid: false,
        message: "Kod nije važeći ili je istekao.",
      });
    }

    return NextResponse.json({
      valid: true,
      code: promo.code,
      percentOff: promo.coupon.percent_off, // e.g. 20 (null if amount-based)
      amountOff: promo.coupon.amount_off, // in cents (null if percent-based)
      currency: promo.coupon.currency,
      duration: promo.coupon.duration, // 'once' = first invoice only
    });
  } catch (error) {
    console.error("Error validating promo code:", error);
    return NextResponse.json(
      { error: "Failed to validate promo code" },
      { status: 500 }
    );
  }
}
