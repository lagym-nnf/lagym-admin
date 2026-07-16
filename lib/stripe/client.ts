import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set in environment variables");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  // Must match the API version pinned by the installed stripe SDK (v14)
  apiVersion: "2023-10-16",
  typescript: true,
});
