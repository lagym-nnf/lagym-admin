import Stripe from "stripe";

// Instantiated lazily: Next.js imports every route during build ("collecting
// page data"), so reading STRIPE_SECRET_KEY at module scope breaks builds in
// environments where it isn't set. The key is only required on first use.
let client: Stripe | null = null;

function getStripe(): Stripe {
  if (!client) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set in environment variables");
    }
    client = new Stripe(process.env.STRIPE_SECRET_KEY, {
      // Must match the API version pinned by the installed stripe SDK (v14)
      apiVersion: "2023-10-16",
      typescript: true,
    });
  }
  return client;
}

export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    const value = getStripe()[prop as keyof Stripe];
    return typeof value === "function" ? value.bind(getStripe()) : value;
  },
});
