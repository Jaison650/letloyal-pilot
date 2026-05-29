import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Link href="/" className="text-sm text-teal-600 hover:underline mb-8 block">← Back to LetLoyal</Link>

        <h1 className="text-4xl font-black text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-gray-400 text-sm mb-10">Last updated: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">1. Who We Are</h2>
            <p>LetLoyal (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) operates the LetLoyal platform at pilot.letloyal.com. We are committed to protecting your personal data in accordance with the GDPR and applicable data protection laws.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">2. Data We Collect</h2>
            <p><strong>For customers:</strong> Name, email address or phone number, loyalty card progress (stamps/points), transaction history, and optional marketing consent.</p>
            <p className="mt-2"><strong>For merchants:</strong> Business name, email, address, phone number, logo, and loyalty campaign data.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">3. How We Use Your Data</h2>
            <ul className="list-disc list-inside space-y-1">
              <li>To operate and provide the LetLoyal loyalty service</li>
              <li>To process stamp/point transactions and redemptions</li>
              <li>To send transactional emails (e.g. password reset)</li>
              <li>With your consent: marketing communications from merchants</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">4. Data Retention</h2>
            <p>We retain your data for as long as your account is active. You may request deletion of your account and associated data at any time by contacting us.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">5. Your Rights (GDPR)</h2>
            <p>Under GDPR, you have the right to: access, rectify, erase, restrict processing, data portability, and object to processing of your personal data. To exercise these rights, contact us at <a href="mailto:privacy@letloyal.com" className="text-teal-600 hover:underline">privacy@letloyal.com</a>.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">6. Cookies</h2>
            <p>We use strictly necessary cookies for authentication and optional cookies for analytics. You can manage your preferences via our cookie banner.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-3">7. Contact</h2>
            <p>Questions? Email us at <a href="mailto:privacy@letloyal.com" className="text-teal-600 hover:underline">privacy@letloyal.com</a></p>
          </section>
        </div>
      </div>
    </div>
  );
}
