import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

// RevenueCat webhook handler — syncs store subscription state (App Store /
// Play Store) into Supabase, mirroring the Stripe webhook for web payments.
// Configure in RevenueCat dashboard: Integrations → Webhooks, with the
// Authorization header set to REVENUECAT_WEBHOOK_AUTH.
// Event reference: https://www.revenuecat.com/docs/integrations/webhooks

interface RevenueCatEvent {
  type: string;
  app_user_id: string;
  aliases?: string[];
  product_id?: string;
  period_type?: string; // NORMAL | TRIAL | INTRO | PROMOTIONAL
  purchased_at_ms?: number;
  expiration_at_ms?: number | null;
  store?: string; // APP_STORE | PLAY_STORE | STRIPE | ...
  environment?: string; // SANDBOX | PRODUCTION
  cancel_reason?: string;
  entitlement_ids?: string[];
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// RevenueCat customers are identified as the Supabase user id via
// Purchases.logIn(). Events from a not-yet-identified device carry an
// anonymous id ($RCAnonymousID:...); look for a UUID among the aliases.
function resolveUserId(event: RevenueCatEvent): string | null {
  const candidates = [event.app_user_id, ...(event.aliases ?? [])];
  return candidates.find((id) => UUID_RE.test(id)) ?? null;
}

function mapStore(store?: string): string | null {
  switch (store) {
    case "APP_STORE":
    case "MAC_APP_STORE":
      return "app_store";
    case "PLAY_STORE":
      return "play_store";
    case "STRIPE":
      return "stripe";
    default:
      return store?.toLowerCase() ?? null;
  }
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const expected = process.env.REVENUECAT_WEBHOOK_AUTH;

  if (!expected || authHeader !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let event: RevenueCatEvent;
  try {
    const body = await request.json();
    event = body.event;
    if (!event?.type) throw new Error("Missing event");
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (event.type === "TEST") {
    return NextResponse.json({ received: true });
  }

  const userId = resolveUserId(event);
  if (!userId) {
    // Anonymous purchase not yet linked to a Supabase user; RevenueCat will
    // send a TRANSFER event once the device logs in.
    console.log(
      `RevenueCat ${event.type}: no Supabase user id (app_user_id: ${event.app_user_id})`
    );
    return NextResponse.json({ received: true });
  }

  const supabase = await createServiceRoleClient();

  const isTrial = event.period_type === "TRIAL";
  const periodStart = event.purchased_at_ms
    ? new Date(event.purchased_at_ms).toISOString()
    : null;
  const periodEnd = event.expiration_at_ms
    ? new Date(event.expiration_at_ms).toISOString()
    : null;

  try {
    switch (event.type) {
      case "INITIAL_PURCHASE":
      case "RENEWAL":
      case "UNCANCELLATION":
      case "PRODUCT_CHANGE":
      case "TRANSFER": {
        const status = isTrial ? "trial" : "active";

        await supabase.from("user_subscriptions").upsert(
          {
            user_id: userId,
            status,
            current_period_start: periodStart,
            current_period_end: periodEnd,
            cancel_at_period_end: false,
            canceled_at: null,
            revenuecat_product_id: event.product_id ?? null,
            store: mapStore(event.store),
          },
          { onConflict: "user_id" }
        );

        await supabase
          .from("profiles")
          .update({
            subscription_status: status,
            subscription_tier: "premium",
            subscription_start_date: periodStart,
            subscription_end_date: periodEnd,
            ...(isTrial && {
              trial_start_date: periodStart,
              trial_end_date: periodEnd,
            }),
          })
          .eq("id", userId);

        console.log(`RevenueCat ${event.type}: user ${userId} → ${status}`);
        break;
      }

      case "CANCELLATION": {
        // Auto-renew turned off (or refund). Access continues until the
        // period ends; the EXPIRATION event revokes it.
        await supabase
          .from("user_subscriptions")
          .update({
            cancel_at_period_end: true,
            canceled_at: new Date().toISOString(),
          })
          .eq("user_id", userId);

        console.log(
          `RevenueCat CANCELLATION: user ${userId} (reason: ${event.cancel_reason})`
        );
        break;
      }

      case "EXPIRATION": {
        await supabase
          .from("user_subscriptions")
          .update({ status: "inactive" })
          .eq("user_id", userId);

        await supabase
          .from("profiles")
          .update({
            subscription_status: "expired",
            subscription_tier: "free",
          })
          .eq("id", userId);

        console.log(`RevenueCat EXPIRATION: user ${userId}`);
        break;
      }

      case "BILLING_ISSUE": {
        await supabase
          .from("user_subscriptions")
          .update({ status: "past_due" })
          .eq("user_id", userId);

        console.log(`RevenueCat BILLING_ISSUE: user ${userId}`);
        break;
      }

      default:
        console.log(`Unhandled RevenueCat event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing RevenueCat webhook:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
