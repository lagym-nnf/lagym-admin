// One-time setup: creates the "LA GYM Membership" product with the agreed
// price lineup (3-day free trial lives on the Checkout Session, not here):
//   1 month  €39   | 3 months €109 | 6 months €199 | 12 months €399
// then prints the SQL to wire them into Supabase subscription_plans.
//
// Usage (from la-gym-admin/):
//   node --env-file=.env.local scripts/create-stripe-prices.mjs
//
// Idempotent: reuses existing prices via lookup_keys, so it's safe to run
// against test keys and again against live keys later.
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY || /your/i.test(process.env.STRIPE_SECRET_KEY)) {
  console.error("STRIPE_SECRET_KEY is missing or still a placeholder.");
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

const PLANS = [
  { months: 1, amount: 3900, lookupKey: "lagym_membership_1m", label: "LA GYM Membership 1 month" },
  { months: 3, amount: 10900, lookupKey: "lagym_membership_3m", label: "LA GYM Membership 3 months" },
  { months: 6, amount: 19900, lookupKey: "lagym_membership_6m", label: "LA GYM Membership 6 months" },
  { months: 12, amount: 39900, lookupKey: "lagym_membership_12m", label: "LA GYM Membership 12 months" },
];

const existing = await stripe.prices.list({
  lookup_keys: PLANS.map((p) => p.lookupKey),
  limit: 10,
});
const byKey = Object.fromEntries(existing.data.map((p) => [p.lookup_key, p]));

let productId = existing.data[0]?.product;
if (!productId) {
  const product = await stripe.products.create({
    name: "LA GYM Membership",
    description: "Full access to workouts, programs, recipes and coaching",
  });
  productId = product.id;
  console.log("Created product:", productId);
} else {
  console.log("Reusing product:", productId);
}

const sql = [];
for (const plan of PLANS) {
  let price = byKey[plan.lookupKey];
  if (price) {
    console.log(`${plan.months}-month price exists:`, price.id);
  } else {
    price = await stripe.prices.create({
      product: productId,
      currency: "eur",
      unit_amount: plan.amount,
      recurring: { interval: "month", interval_count: plan.months },
      lookup_key: plan.lookupKey,
      nickname: plan.label,
    });
    console.log(`Created ${plan.months}-month price:`, price.id);
  }
  sql.push(
    `UPDATE subscription_plans SET stripe_price_id = '${price.id}' ` +
      `WHERE interval = 'month' AND interval_count = ${plan.months} AND is_active = true;`
  );
}

console.log(`
--- Run this in the Supabase SQL Editor ---

${sql.join("\n")}
`);
