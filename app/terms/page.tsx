import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use — LA GYM",
  description: "Terms of Use for the LA GYM app",
};

// TODO: replace the placeholders below (legal entity, address, contact email)
// and have the final text reviewed before launch.
const COMPANY = "LA GYM"; // legal entity name
const CONTACT_EMAIL = "support@lagym-app.eu";
const LAST_UPDATED = "13 July 2026";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-gray-800">
      <h1 className="text-3xl font-extrabold text-gray-900">Terms of Use</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: {LAST_UPDATED}</p>

      <section className="mt-8 space-y-6 leading-relaxed">
        <p>
          These Terms of Use (&quot;Terms&quot;) govern your use of the LA GYM
          mobile application and related services (the &quot;Service&quot;),
          operated by {COMPANY}. By creating an account or using the Service,
          you agree to these Terms.
        </p>

        <h2 className="text-xl font-bold text-gray-900">1. The Service</h2>
        <p>
          LA GYM provides workout programs, exercise videos, nutrition
          recipes, challenges, progress tracking, coaching features, and a
          shop for fitness merchandise. Parts of the Service require a paid
          subscription (&quot;Premium&quot;).
        </p>

        <h2 className="text-xl font-bold text-gray-900">
          2. Subscriptions &amp; free trial
        </h2>
        <p>
          Premium subscriptions are offered as auto-renewing monthly or yearly
          plans, purchased through the Apple App Store or Google Play. New
          subscribers receive a <strong>3-day free trial</strong>; you will
          not be charged if you cancel before the trial ends. After the trial,
          the subscription price shown at purchase is charged to your store
          account and renews automatically until cancelled.
        </p>
        <p>
          You can cancel anytime in your App Store or Google Play account
          settings; cancellation takes effect at the end of the current
          billing period. Refunds are handled by Apple or Google under their
          respective policies. Purchases made on our website are processed by
          Stripe and governed by the terms shown at checkout.
        </p>

        <h2 className="text-xl font-bold text-gray-900">3. Shop purchases</h2>
        <p>
          Physical products ordered in the shop are paid via Stripe. Prices
          include applicable VAT. Statutory withdrawal and return rights under
          EU consumer law apply to physical goods.
        </p>

        <h2 className="text-xl font-bold text-gray-900">4. Health disclaimer</h2>
        <p>
          The Service provides general fitness and nutrition information and
          is not medical advice. Consult a physician before beginning any
          exercise or nutrition program, especially if you have a medical
          condition. You use the workouts at your own risk; stop exercising
          immediately if you feel pain, dizziness, or discomfort.
        </p>

        <h2 className="text-xl font-bold text-gray-900">5. Your account</h2>
        <p>
          You are responsible for keeping your login credentials secure and
          for all activity under your account. You must be at least 16 years
          old (or the age of digital consent in your country) to use the
          Service.
        </p>

        <h2 className="text-xl font-bold text-gray-900">6. Content</h2>
        <p>
          All workout videos, programs, recipes, and other content are owned
          by {COMPANY} or its licensors and are provided for your personal,
          non-commercial use. You may not copy, distribute, or resell them.
        </p>

        <h2 className="text-xl font-bold text-gray-900">7. Liability</h2>
        <p>
          To the extent permitted by law, {COMPANY} is liable only for damage
          caused by intent or gross negligence, and for injury to life, body,
          or health. Mandatory statutory consumer rights remain unaffected.
        </p>

        <h2 className="text-xl font-bold text-gray-900">8. Changes</h2>
        <p>
          We may update these Terms; material changes will be announced in the
          app in advance. Continued use after changes take effect constitutes
          acceptance.
        </p>

        <h2 className="text-xl font-bold text-gray-900">9. Contact</h2>
        <p>
          {COMPANY} — <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </main>
  );
}
