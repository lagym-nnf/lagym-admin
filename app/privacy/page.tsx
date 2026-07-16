import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — LA GYM",
  description: "Privacy Policy for the LA GYM app",
};

// TODO: replace the placeholders below (legal entity, address, contact email)
// and have the final text reviewed before launch (GDPR).
const COMPANY = "LA GYM"; // legal entity name (data controller)
const CONTACT_EMAIL = "support@lagym-app.eu";
const LAST_UPDATED = "13 July 2026";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 text-gray-800">
      <h1 className="text-3xl font-extrabold text-gray-900">Privacy Policy</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: {LAST_UPDATED}</p>

      <section className="mt-8 space-y-6 leading-relaxed">
        <p>
          This policy explains how {COMPANY} (&quot;we&quot;), as data
          controller, processes your personal data when you use the LA GYM app
          and website, in accordance with the EU General Data Protection
          Regulation (GDPR).
        </p>

        <h2 className="text-xl font-bold text-gray-900">1. Data we collect</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Account data</strong> — email address, name, and password
            (or your Google/Apple sign-in identifier).
          </li>
          <li>
            <strong>Profile &amp; fitness data</strong> — data you choose to
            enter: date of birth, weight, height, fitness goals and level,
            workout completions, habit tracking, progress photos.
          </li>
          <li>
            <strong>Subscription &amp; purchase data</strong> — subscription
            status and plan, order history. Payment details are processed by
            Apple, Google, or Stripe — we never see your full card number.
          </li>
          <li>
            <strong>Shipping data</strong> — name and address, when you order
            physical products.
          </li>
        </ul>

        <h2 className="text-xl font-bold text-gray-900">
          2. Why we process it (legal bases)
        </h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            To provide the Service, manage your account, and deliver orders —
            performance of a contract (Art. 6(1)(b) GDPR).
          </li>
          <li>
            Health-related fitness data you enter is processed with your
            explicit consent (Art. 9(2)(a) GDPR), which you may withdraw at
            any time by deleting the data or your account.
          </li>
          <li>
            Fraud prevention, security, and service improvement — legitimate
            interest (Art. 6(1)(f) GDPR).
          </li>
        </ul>

        <h2 className="text-xl font-bold text-gray-900">3. Processors we use</h2>
        <p>
          Your data is stored and processed by service providers acting on our
          behalf: Supabase (database, authentication, and file storage),
          RevenueCat (subscription management), Stripe (payments for shop and
          web purchases), and Apple/Google (in-app purchases, as independent
          controllers). Data may be processed outside the EU under EU Standard
          Contractual Clauses.
        </p>

        <h2 className="text-xl font-bold text-gray-900">4. Retention</h2>
        <p>
          We keep your data while your account exists. If you delete your
          account, personal data is deleted, except where we must retain
          records (e.g. invoices) under statutory retention obligations.
        </p>

        <h2 className="text-xl font-bold text-gray-900">5. Your rights</h2>
        <p>
          You have the right to access, rectify, delete, and export your data,
          to restrict or object to processing, and to withdraw consent at any
          time. Contact us at{" "}
          <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          You may also lodge a complaint with your local data protection
          authority.
        </p>

        <h2 className="text-xl font-bold text-gray-900">6. Contact</h2>
        <p>
          {COMPANY} —{" "}
          <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </main>
  );
}
