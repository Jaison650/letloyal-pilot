import Link from 'next/link';
import { Stamp, Coins, QrCode, Gift, Star, ArrowRight, Building2 } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">

      {/* Nav */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-sm">L</span>
            </div>
            <span className="font-bold text-gray-900">LetLoyal</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/auth/login" className="text-sm font-semibold text-gray-600 hover:text-teal-600 transition-colors">
              Sign In
            </Link>
            <Link href="/merchant/signup" className="btn-primary btn-sm">
              For Merchants
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-teal-50 text-teal-700 px-4 py-2 rounded-full text-sm font-semibold mb-8 border border-teal-100">
          <Star size={14} fill="currentColor" /> Loyalty made simple for local businesses
        </div>
        <h1 className="text-5xl sm:text-6xl font-black text-gray-900 leading-tight mb-6">
          Reward your customers.<br />
          <span className="text-teal-600">Grow your business.</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          LetLoyal lets local shops run stamp card and points loyalty programs in minutes.
          No app download needed — customers scan a QR code and start earning.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/merchant/signup" className="btn-primary btn-lg gap-2 text-base">
            Start Free Trial <ArrowRight size={18} />
          </Link>
          <Link href="/auth/signup" className="btn-secondary btn-lg text-base">
            Join as Customer
          </Link>
        </div>
        <p className="text-xs text-gray-400 mt-5">No credit card · Setup in 5 minutes · Cancel anytime</p>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-gray-900">How it works</h2>
            <p className="text-gray-500 mt-2">For customers, it&apos;s as simple as scanning a QR code.</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-8">
            {[
              { step: '1', icon: QrCode, title: 'Scan', desc: 'Customer scans the merchant QR code at the counter — no app needed, just the camera.' },
              { step: '2', icon: Star,   title: 'Earn', desc: 'They collect stamps or points automatically. Progress tracked in real time.' },
              { step: '3', icon: Gift,   title: 'Redeem', desc: 'Once the threshold is reached, a 6-digit code is shown. Merchant taps to validate.' },
            ].map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="text-center">
                <div className="w-14 h-14 bg-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Icon size={24} className="text-white" />
                </div>
                <p className="text-xs font-black text-teal-600 tracking-wide mb-1">STEP {step}</p>
                <h3 className="font-bold text-xl text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Campaign types */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-gray-900">Two ways to reward</h2>
            <p className="text-gray-500 mt-2">Choose the loyalty model that fits your business.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="card border-2 border-teal-100 space-y-4">
              <div className="w-12 h-12 bg-teal-50 rounded-2xl flex items-center justify-center">
                <Stamp size={22} className="text-teal-600" />
              </div>
              <h3 className="font-bold text-xl text-gray-900">Stamp Cards</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Classic loyalty — customer visits 10 times, gets a free coffee.
                Simple, familiar, and proven to drive repeat visits.
              </p>
              <div className="flex gap-1">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className={`flex-1 aspect-square rounded-lg ${i < 7 ? 'bg-teal-600' : 'bg-gray-100'}`} />
                ))}
              </div>
              <p className="text-xs text-gray-400">7 of 10 stamps collected</p>
            </div>

            <div className="card border-2 border-purple-100 space-y-4">
              <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                <Coins size={22} className="text-purple-600" />
              </div>
              <h3 className="font-bold text-xl text-gray-900">Points &amp; Spend</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Earn points on every euro spent. Set your own rate and reward threshold.
                Perfect for variable-spend businesses like restaurants or salons.
              </p>
              <div className="h-2 bg-purple-100 rounded-full">
                <div className="h-full w-3/4 bg-purple-600 rounded-full" />
              </div>
              <p className="text-xs text-gray-400">750 of 1,000 points → €10 voucher</p>
            </div>
          </div>
        </div>
      </section>

      {/* For merchants */}
      <section className="bg-gray-900 py-20 text-white">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-black mb-4">Built for local merchants</h2>
          <p className="text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            No technical skills needed. Set up your loyalty program in minutes, print your QR code,
            and start rewarding customers today.
          </p>
          <div className="grid sm:grid-cols-4 gap-6 text-left mb-12">
            {[
              { icon: Building2, title: 'Easy Setup',      desc: 'Create campaigns, upload logo, print QR — done in under 10 minutes.' },
              { icon: QrCode,    title: 'QR Kiosk Mode',   desc: 'Full-screen QR display for your counter. Auto-refreshes for points campaigns.' },
              { icon: Star,      title: 'Analytics',       desc: 'See who&apos;s close to a reward, who\'s gone dormant, and daily scan trends.' },
              { icon: Gift,      title: 'OTP Validator',   desc: 'Customers show a 6-digit code. You tap confirm. Reward validated in seconds.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-gray-800 rounded-2xl p-5">
                <Icon size={20} className="text-teal-400 mb-3" />
                <p className="font-bold text-sm mb-1">{title}</p>
                <p className="text-gray-400 text-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: desc }} />
              </div>
            ))}
          </div>
          <Link href="/merchant/signup" className="btn-primary btn-lg gap-2">
            Create Your Loyalty Program <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-10">
        <div className="max-w-5xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-teal-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-black text-xs">L</span>
            </div>
            <span className="font-bold text-gray-700 text-sm">LetLoyal</span>
          </div>
          <div className="flex gap-6 text-xs text-gray-400">
            <Link href="/privacy" className="hover:text-teal-600 transition-colors">Privacy Policy</Link>
            <Link href="/terms"   className="hover:text-teal-600 transition-colors">Terms of Service</Link>
            <Link href="/merchant/login" className="hover:text-teal-600 transition-colors">Merchant Login</Link>
          </div>
          <p className="text-xs text-gray-300">© {new Date().getFullYear()} LetLoyal. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
