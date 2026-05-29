'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, XCircle, Loader2, Gift, Star, Coins } from 'lucide-react';
import Link from 'next/link';

interface ScanResult {
  ok:                boolean;
  campaign_type:     'stamp' | 'points';
  campaign_name:     string;
  reward_value:      string;
  reward_threshold:  number;
  stamp_count:       number;
  points_balance:    number;
  points_earned:     number;
  amount_euro:       number;
  threshold_reached: boolean;
  enrollment_id:     string;
  merchant_name:     string;
  logo_url:          string | null;
  brand_color:       string;
  otp_code?:         string;
  otp_expires_at?:   string;
  error?:            string;
}

interface ScanProcessorProps {
  m:    string;
  c:    string;
  amt?: string;
  ts?:  string;
  sig?: string;
}

export default function ScanProcessor({ m, c, amt, ts, sig }: ScanProcessorProps) {
  const router   = useRouter();
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error,  setError]  = useState('');
  const [done,   setDone]   = useState(false);

  useEffect(() => {
    async function process() {
      try {
        const res  = await fetch('/api/scan', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ m, c, amt, ts, sig }),
        });
        const data: ScanResult = await res.json();
        if (!res.ok) { setError(data.error ?? 'Scan failed.'); }
        else          { setResult(data); }
      } catch {
        setError('Network error. Please try again.');
      } finally {
        setDone(true);
      }
    }
    process();
    // run once on mount — intentional
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!done) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 size={40} className="text-teal-600 animate-spin mx-auto" />
          <p className="text-gray-600 font-medium">Processing your scan…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-sm w-full card text-center space-y-4">
          <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto">
            <XCircle size={32} className="text-red-500" />
          </div>
          <h2 className="font-bold text-xl text-gray-900">Scan Failed</h2>
          <p className="text-gray-500 text-sm">{error}</p>
          <Link href="/dashboard" className="btn-primary btn-md w-full justify-center">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const progress   = result.campaign_type === 'stamp' ? result.stamp_count : result.points_balance;
  const pct        = Math.min(100, Math.round((progress / result.reward_threshold) * 100));
  const color      = result.brand_color || '#0d9488';
  const initial    = result.merchant_name?.[0]?.toUpperCase() ?? 'M';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8">
      <div className="max-w-sm w-full space-y-4">

        {/* Merchant card */}
        <div
          className="rounded-3xl p-6 text-white shadow-lg"
          style={{ background: `linear-gradient(135deg, ${color} 0%, ${color}cc 100%)` }}
        >
          {/* Header */}
          <div className="flex items-center gap-3">
            {result.logo_url ? (
              <img src={result.logo_url} alt="" className="w-12 h-12 rounded-2xl object-cover bg-white/20" />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-xl">
                {initial}
              </div>
            )}
            <div>
              <p className="font-bold">{result.merchant_name}</p>
              <p className="text-white/70 text-sm">{result.campaign_name}</p>
            </div>
          </div>

          {/* Earned */}
          <div className="mt-5 bg-white/20 rounded-2xl p-4 text-center">
            {result.campaign_type === 'stamp' ? (
              <>
                <Star size={28} className="mx-auto mb-1" fill="white" />
                <p className="font-black text-3xl">+1 Stamp</p>
                <p className="text-white/70 text-sm mt-1">
                  {result.stamp_count} of {result.reward_threshold} collected
                </p>
              </>
            ) : (
              <>
                <Coins size={28} className="mx-auto mb-1" />
                <p className="font-black text-3xl">+{result.points_earned} pts</p>
                <p className="text-white/70 text-sm mt-1">
                  Spent €{Number(result.amount_euro).toFixed(2)} · {result.points_balance} pts total
                </p>
              </>
            )}
          </div>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white/80 rounded-full transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-white/60 text-xs mt-1.5 text-center">
              {pct}% toward: <span className="text-white/80 font-semibold">{result.reward_value}</span>
            </p>
          </div>

          {/* Reward ready */}
          {result.threshold_reached && result.otp_code && (
            <div className="mt-4 bg-white/20 rounded-2xl p-4 text-center">
              <p className="font-bold text-sm mb-1">🎉 Reward Unlocked!</p>
              <p className="text-white/70 text-xs mb-3">Show this code to the merchant</p>
              <p className="text-4xl font-black tracking-[0.3em]">{result.otp_code}</p>
              <p className="text-white/60 text-xs mt-2">Valid for 5 minutes</p>
            </div>
          )}

          {result.threshold_reached && !result.otp_code && (
            <div className="mt-4 bg-white/20 rounded-2xl p-3 text-center">
              <p className="font-semibold text-sm">🎉 You&apos;ve already earned this reward!</p>
              <p className="text-white/70 text-xs mt-0.5">Check your dashboard to redeem it.</p>
            </div>
          )}
        </div>

        {/* Done — success message */}
        <div className="card flex items-center gap-3 py-4">
          <CheckCircle2 size={20} className="text-teal-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-gray-900">Scan recorded!</p>
            <p className="text-xs text-gray-400">Keep collecting to earn your reward</p>
          </div>
          <Gift size={16} className="text-gray-300 shrink-0" />
        </div>

        <Link href="/dashboard" className="btn-primary btn-md w-full flex items-center justify-center">
          View All Cards →
        </Link>
      </div>
    </div>
  );
}
