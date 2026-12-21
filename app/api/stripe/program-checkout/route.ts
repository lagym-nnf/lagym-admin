import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { createServiceRoleClient } from "@/lib/supabase/server";

/**
 * One-time purchase of a paid program (programs.price > 0) through
 * hosted Stripe Checkout. The webhook records the purchase in
 * user_program_purchases on checkout.session.completed.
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
    const { programId, successUrl, cancelUrl } = body as {
      programId: string;
      successUrl: string;
      cancelUrl: string;
    };

    if (!programId || !successUrl || !cancelUrl) {
      return NextResponse.json(
        { error: "programId, successUrl and cancelUrl are required" },
        { status: 400 }
      );
    }

    // Price comes from the database, never from the client
    const { data: program, error: programError } = await supabase
      .from("programs")
      .select("id, title, price, is_active")
      .eq("id", programId)
      .single();

    if (programError || !program || !program.is_active) {
      return NextResponse.json({ error: "Program not found" }, { status: 404 });
    }

    const price = Number(program.price ?? 0);
    if (price <= 0) {
      return NextResponse.json(
        { error: "Program is not a paid program" },
        { status: 400 }
      );
    }

    // Already purchased? Don't charge twice.
    const { data: existing } = await supabase
      .from("user_program_purchases")
      .select("id")
      .eq("user_id", user.id)
      .eq("program_id", programId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "Program is already purchased" },
        { status: 409 }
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

    // payment_method_types intentionally omitted — Stripe picks eligible
    // payment methods dynamically from Dashboard settings.
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "eur",
            unit_amount: Math.round(price * 100),
            product_data: { name: program.title },
          },
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        user_id: user.id,
        program_id: program.id,
        purchase_type: "program",
      },
      payment_intent_data: {
        metadata: {
          user_id: user.id,
          program_id: program.id,
          purchase_type: "program",
        },
      },
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    console.error("Error creating program checkout:", error);
    return NextResponse.json(
      { error: "Failed to create program checkout" },
      { status: 500 }
    );
  }
}
