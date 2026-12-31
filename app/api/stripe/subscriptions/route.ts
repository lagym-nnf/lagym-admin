import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { findActivePromotionCode, isMonthlyPlan } from "@/lib/stripe/promo";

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

    // Verify user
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
    const { planId, successUrl, cancelUrl, promotionCode } = body as {
      planId: string;
      successUrl: string;
      cancelUrl: string;
      promotionCode?: string;
    };

    if (!planId) {
      return NextResponse.json(
        { error: "Plan ID is required" },
        { status: 400 }
      );
    }

    // Get the plan from database
    const { data: plan, error: planError } = await supabase
      .from("subscription_plans")
      .select("id, name, stripe_price_id, price, interval, interval_count")
      .eq("id", planId)
      .eq("is_active", true)
      .single();

    if (planError || !plan) {
      return NextResponse.json(
        { error: "Plan not found" },
        { status: 404 }
      );
    }

    if (!plan.stripe_price_id) {
      return NextResponse.json(
        { error: "Plan is not configured for Stripe payments" },
        { status: 400 }
      );
    }

    // Get or create Stripe customer
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id, email, full_name")
      .eq("id", user.id)
      .single();

    let customerId = profile?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || profile?.email,
        name: profile?.full_name || undefined,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;

      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
    }

    // Discount codes are restricted to the monthly plan (business rule:
    // first-month discount on the 1-month membership only). "First month
    // only" itself comes from creating coupons with duration=once.
    let promoId: string | undefined;
    if (promotionCode) {
      if (!isMonthlyPlan(plan)) {
        return NextResponse.json(
          { error: "Kod vrijedi samo za mjesečnu članarinu." },
          { status: 400 }
        );
      }
      const promo = await findActivePromotionCode(promotionCode);
      if (!promo) {
        return NextResponse.json(
          { error: "Kod nije važeći ili je istekao." },
          { status: 400 }
        );
      }
      promoId = promo.id;
    }

    // Only first-time subscribers get the free trial — a returning
    // customer who canceled earlier would otherwise re-trial forever.
    const { data: priorSubscription } = await supabase
      .from("user_subscriptions")
      .select("id")
      .eq("user_id", user.id)
      .not("stripe_subscription_id", "is", null)
      .maybeSingle();

    // Create Stripe Checkout Session for subscription.
    // payment_method_types is intentionally omitted so Stripe picks
    // eligible payment methods dynamically from Dashboard settings.
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [
        {
          price: plan.stripe_price_id,
          quantity: 1,
        },
      ],
      success_url: successUrl || `${request.headers.get("origin")}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${request.headers.get("origin")}/subscription/cancel`,
      metadata: {
        user_id: user.id,
        plan_id: plan.id,
        plan_name: plan.name,
      },
      subscription_data: {
        ...(priorSubscription ? {} : { trial_period_days: 3 }),
        metadata: {
          user_id: user.id,
          plan_id: plan.id,
        },
      },
      // Discount codes are applied through the app's own field (validated
      // above, monthly plan only) — Checkout's built-in promo field stays
      // off so codes can't be redeemed on other plans.
      ...(promoId ? { discounts: [{ promotion_code: promoId }] } : {}),
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error("Error creating subscription checkout:", error);
    return NextResponse.json(
      { error: "Failed to create subscription checkout" },
      { status: 500 }
    );
  }
}

// Get current subscription status
export async function GET(request: NextRequest) {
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

    // Get user's subscription from database
    const { data: subscription } = await supabase
      .from("user_subscriptions")
      .select(`
        *,
        plan:subscription_plans(*)
      `)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (!subscription) {
      return NextResponse.json({
        hasActiveSubscription: false,
        subscription: null,
      });
    }

    return NextResponse.json({
      hasActiveSubscription: true,
      subscription: {
        id: subscription.id,
        status: subscription.status,
        planName: subscription.plan?.name,
        currentPeriodEnd: subscription.current_period_end,
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
    });
  } catch (error) {
    console.error("Error getting subscription:", error);
    return NextResponse.json(
      { error: "Failed to get subscription" },
      { status: 500 }
    );
  }
}
