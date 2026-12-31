import Stripe from "stripe";
import { stripe } from "@/lib/stripe/client";

/** A subscription plan is promo-eligible only when it bills monthly —
 * discount codes are a monthly-membership perk by business decision. */
export function isMonthlyPlan(plan: {
  interval: string;
  interval_count: number;
}): boolean {
  return plan.interval === "month" && plan.interval_count === 1;
}

/**
 * Look up an active Stripe promotion code by its customer-facing code
 * (case-insensitive on Stripe's side). Returns null when the code does not
 * exist, is deactivated/expired, or its underlying coupon is no longer valid.
 */
export async function findActivePromotionCode(
  code: string
): Promise<Stripe.PromotionCode | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;

  const result = await stripe.promotionCodes.list({
    code: trimmed,
    active: true,
    limit: 1,
  });

  const promo = result.data[0];
  if (!promo) return null;

  const coupon = promo.coupon;
  if (!coupon || !coupon.valid) return null;

  return promo;
}
