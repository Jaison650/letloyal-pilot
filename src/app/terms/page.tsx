import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Link href="/" className="text-sm text-teal-600 hover:underline mb-8 block">← Back to LetLoyal</Link>

        <h1 className="text-4xl font-black text-gray-900 mb-2">Terms of Service</h1>
        <p className="text-gray-400 text-sm mb-10">Last updated: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>

        <div className="space-y-8 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">1. Acceptance</h2>
            <p>By using LetLoyal (&quot;Service&quot;) you agree to these Terms. If you disagree, do not use the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">2. Service Description</h2>
            <p>LetLoyal provides a platform for local merchants to run QR-based loyalty programmes and for customers to collect stamps and points.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">3. Merchant Responsibilities</h2>
            <p>Merchants are responsible for honouring their published loyalty rewards, maintaining accurate campaign information, and complying with applicable consumer protection laws.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">4. Customer Accounts</h2>
            <p>You are responsible for keeping your account credentials secure. Points and stamps have no monetary value and are non-transferable.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">5. Limitation of Liability</h2>
            <p>LetLoyal is provided &quot;as is&quot;. We are not liable for losses arising from merchant programme changes, technical outages, or reward redemption failures beyond our reasonable control.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">6. Termination</h2>
            <p>We reserve the right to suspend accounts that violate these Terms. You may delete your account at any time.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">7. Contact</h2>
            <p>Questions? Email <a href="mailto:hello@letloyal.com" className="text-teal-600 hover:underline">hello@letloyal.com</a></p>
          </section>
        </div>
      </div>
    </div>
  );
}
