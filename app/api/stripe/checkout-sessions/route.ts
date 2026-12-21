import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";

interface CartItem {
  productId: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

interface ShippingAddress {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

/**
 * Shop checkout for the web app: creates the order (same shape as the
 * native payment-intents route) and returns a hosted Stripe Checkout URL
 * instead of a PaymentIntent client secret, because flutter_stripe's
 * payment sheet has no web implementation. Fulfillment happens in the
 * webhook on checkout.session.completed / async_payment_succeeded.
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
    const { items, shippingAddress, successUrl, cancelUrl } = body as {
      items: CartItem[];
      shippingAddress: ShippingAddress;
      successUrl: string;
      cancelUrl: string;
    };

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items provided" }, { status: 400 });
    }

    if (!successUrl || !cancelUrl) {
      return NextResponse.json(
        { error: "successUrl and cancelUrl are required" },
        { status: 400 }
      );
    }

    // Fetch product prices from database (never trust client-side prices)
    const productIds = items.map((item) => item.productId);
    const { data: products, error: productsError } = await supabase
      .from("shop_products")
      .select("id, name, price, sale_price, stock_quantity")
      .in("id", productIds);

    if (productsError || !products) {
      return NextResponse.json(
        { error: "Failed to fetch products" },
        { status: 500 }
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItems: Array<{
      product_id: string;
      product_name: string;
      product_price: number;
      quantity: number;
      subtotal: number;
    }> = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: `Product ${item.productId} not found` },
          { status: 400 }
        );
      }

      if (product.stock_quantity !== null && product.stock_quantity < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}` },
          { status: 400 }
        );
      }

      const priceInCents = Math.round(
        (product.sale_price || product.price) * 100
      );
      const itemSubtotal = priceInCents * item.quantity;
      subtotal += itemSubtotal;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        product_price: priceInCents,
        quantity: item.quantity,
        subtotal: itemSubtotal,
      });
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

    // Create order in Supabase with pending status
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        status: "pending",
        subtotal: subtotal,
        total_amount: subtotal,
        currency: "eur",
        shipping_address: shippingAddress as unknown as Json,
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error("Error creating order:", orderError);
      return NextResponse.json(
        { error: "Failed to create order" },
        { status: 500 }
      );
    }

    const { error: itemsError } = await supabase.from("order_items").insert(
      orderItems.map((item) => ({
        order_id: order.id,
        ...item,
      }))
    );

    if (itemsError) {
      console.error("Error creating order items:", itemsError);
      await supabase.from("orders").delete().eq("id", order.id);
      return NextResponse.json(
        { error: "Failed to create order items" },
        { status: 500 }
      );
    }

    // payment_method_types intentionally omitted — Stripe picks eligible
    // payment methods dynamically from Dashboard settings.
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "payment",
      line_items: orderItems.map((item) => ({
        price_data: {
          currency: "eur",
          unit_amount: item.product_price,
          product_data: { name: item.product_name },
        },
        quantity: item.quantity,
      })),
      // The app can't know the order id before this call, so it sends an
      // {ORDER_ID} placeholder in its return URLs.
      success_url: successUrl.replace("{ORDER_ID}", order.id),
      cancel_url: cancelUrl.replace("{ORDER_ID}", order.id),
      metadata: {
        order_id: order.id,
        user_id: user.id,
      },
      payment_intent_data: {
        metadata: {
          order_id: order.id,
          user_id: user.id,
        },
      },
    });

    await supabase
      .from("orders")
      .update({ stripe_payment_intent_id: session.payment_intent as string | null })
      .eq("id", order.id);

    return NextResponse.json({
      url: session.url,
      orderId: order.id,
      amount: subtotal,
    });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
