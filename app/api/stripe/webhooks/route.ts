import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe/client";
import { createServiceRoleClient } from "@/lib/supabase/server";
import Stripe from "stripe";

type ServiceRoleClient = Awaited<ReturnType<typeof createServiceRoleClient>>;

/**
 * Mirror the Stripe subscription state onto the profiles row. The Flutter
 * app (web, and mobile when RevenueCat is unconfigured) derives access from
 * profiles.subscription_status / trial_end_date / subscription_end_date,
 * so this is what actually gates the app.
 *
 * profiles.subscription_status live CHECK allows:
 * 'active' | 'trial' | 'expired' | 'cancelled'.
 */
async function syncProfileSubscription(
  supabase: ServiceRoleClient,
  userId: string,
  subscription: Stripe.Subscription
) {
  let status: "active" | "trial" | "expired" | "cancelled";
  switch (subscription.status) {
    case "trialing":
      status = "trial";
      break;
    case "active":
    case "past_due": // keep access during Stripe's dunning retries
      status = "active";
      break;
    case "canceled":
      status = "cancelled";
      break;
    case "incomplete":
      return; // initial payment still in flight — don't touch the profile
    default: // unpaid, incomplete_expired, paused
      status = "expired";
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      subscription_status: status,
      subscription_tier:
        status === "active" || status === "trial" ? "premium" : "free",
      trial_end_date: subscription.trial_end
        ? new Date(subscription.trial_end * 1000).toISOString()
        : null,
      subscription_end_date: new Date(
        subscription.current_period_end * 1000
      ).toISOString(),
    })
    .eq("id", userId);

  if (error) {
    console.error(`Failed to sync profile ${userId}:`, error);
  }
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  const supabase = await createServiceRoleClient();

  try {
    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata.order_id;

        if (orderId) {
          // Update order status to paid
          await supabase
            .from("orders")
            .update({
              status: "paid",
              paid_at: new Date().toISOString(),
            })
            .eq("id", orderId);

          console.log(`Order ${orderId} marked as paid`);
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata.order_id;

        if (orderId) {
          await supabase
            .from("orders")
            .update({ status: "failed" })
            .eq("id", orderId);

          console.log(`Order ${orderId} marked as failed`);
        }
        break;
      }

      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;

        // One-time payments on web. payment_status can be "unpaid" on
        // completed for async methods — those get fulfilled by the later
        // async_payment_succeeded event.
        if (session.mode === "payment") {
          if (session.payment_status !== "paid") break;

          // Paid program purchase
          if (
            session.metadata?.purchase_type === "program" &&
            session.metadata.program_id &&
            session.metadata.user_id
          ) {
            const { error } = await supabase
              .from("user_program_purchases")
              .upsert(
                {
                  user_id: session.metadata.user_id,
                  program_id: session.metadata.program_id,
                  amount: (session.amount_total ?? 0) / 100,
                  currency: session.currency ?? "eur",
                  stripe_payment_intent_id:
                    (session.payment_intent as string | null) ?? null,
                },
                { onConflict: "user_id,program_id" }
              );
            if (error) {
              console.error("Failed to record program purchase:", error);
            } else {
              console.log(
                `Program ${session.metadata.program_id} purchased by ${session.metadata.user_id}`
              );
            }
            break;
          }

          // Shop order
          const orderId = session.metadata?.order_id;
          if (orderId) {
            await supabase
              .from("orders")
              .update({
                status: "paid",
                paid_at: new Date().toISOString(),
              })
              .eq("id", orderId);

            console.log(`Order ${orderId} marked as paid (Checkout)`);
          }
          break;
        }

        if (session.mode === "subscription" && session.subscription) {
          const userId = session.metadata?.user_id;
          const planId = session.metadata?.plan_id;

          if (userId && planId) {
            // Get subscription details from Stripe
            const subscription = await stripe.subscriptions.retrieve(
              session.subscription as string
            );

            // Upsert user subscription in database
            await supabase
              .from("user_subscriptions")
              .upsert({
                user_id: userId,
                plan_id: planId,
                stripe_subscription_id: subscription.id,
                status: subscription.status,
                current_period_start: new Date(
                  subscription.current_period_start * 1000
                ).toISOString(),
                current_period_end: new Date(
                  subscription.current_period_end * 1000
                ).toISOString(),
                cancel_at_period_end: subscription.cancel_at_period_end,
              }, {
                onConflict: "user_id",
              });

            await syncProfileSubscription(supabase, userId, subscription);

            console.log(`Subscription created/updated for user ${userId}`);
          }
        }
        break;
      }

      case "checkout.session.async_payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.order_id;

        if (session.mode === "payment" && orderId) {
          await supabase
            .from("orders")
            .update({ status: "failed" })
            .eq("id", orderId);

          console.log(`Order ${orderId} marked as failed (Checkout)`);
        }
        break;
      }

      case "customer.subscription.updated": {
        // The endpoint delivers snapshot payloads on a newer API version
        // than the pinned SDK (current_period_* moved off the subscription
        // object there), so re-fetch through the SDK to get the shapes
        // this handler expects.
        const subscription = await stripe.subscriptions.retrieve(
          (event.data.object as Stripe.Subscription).id
        );
        const userId = subscription.metadata?.user_id;

        if (userId) {
          await supabase
            .from("user_subscriptions")
            .update({
              status: subscription.status,
              current_period_start: new Date(
                subscription.current_period_start * 1000
              ).toISOString(),
              current_period_end: new Date(
                subscription.current_period_end * 1000
              ).toISOString(),
              cancel_at_period_end: subscription.cancel_at_period_end,
            })
            .eq("user_id", userId);

          await syncProfileSubscription(supabase, userId, subscription);

          console.log(`Subscription updated for user ${userId}`);
        }
        break;
      }

      case "customer.subscription.deleted": {
        // Same API-version mismatch as above; retrieve works for
        // canceled subscriptions too.
        const subscription = await stripe.subscriptions.retrieve(
          (event.data.object as Stripe.Subscription).id
        );
        const userId = subscription.metadata?.user_id;

        if (userId) {
          // Mark subscription as canceled
          await supabase
            .from("user_subscriptions")
            .update({
              status: "canceled",
              canceled_at: new Date().toISOString(),
            })
            .eq("user_id", userId);

          await syncProfileSubscription(supabase, userId, subscription);

          console.log(`Subscription canceled for user ${userId}`);
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        // invoice.subscription moved to parent.subscription_details on
        // newer API versions — support both payload shapes.
        const subscriptionId = (invoice.subscription ??
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (invoice as any).parent?.subscription_details?.subscription) as string;

        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata?.user_id;

          if (userId) {
            await supabase
              .from("user_subscriptions")
              .update({ status: "past_due" })
              .eq("user_id", userId);

            console.log(`Subscription marked past_due for user ${userId}`);
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
