'use client';
import { useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface RedemptionValidatorProps {
  merchantSlug: string;
}

type ValidateResult = {
  ok:           boolean;
  customerName: string;
  reward:       string;
  campaign:     string;
} | null;

export default function RedemptionValidator({ merchantSlug }: RedemptionValidatorProps) {
  const [otp,     setOtp]     = useState('');
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState<ValidateResult>(null);
  const [error,   setError]   = useState('');

  async function handleValidate(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length !== 6) { setError('Enter the 6-digit OTP code.'); return; }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res  = await fetch(`/api/merchants/${merchantSlug}/validate`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ otp }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Validation failed.'); return; }
      setResult({ ok: true, customerName: data.customerName, reward: data.reward, campaign: data.campaign });
      setOtp('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 py-2">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-teal-50 flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 size={32} className="text-teal-600" />
        </div>
        <h2 className="font-bold text-xl text-gray-900">Validate Reward</h2>
        <p className="text-sm text-gray-500 mt-1">Enter the 6-digit OTP the customer shows you</p>
      </div>

      {result?.ok && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center space-y-2 animate-fade-in">
          <CheckCircle2 size={32} className="text-green-600 mx-auto" />
          <p className="font-bold text-green-800">Reward Validated! 🎉</p>
          <p className="text-sm text-green-700">
            <strong>{result.customerName}</strong> has earned: <strong>{result.reward}</strong>
          </p>
          <p className="text-xs text-green-600">{result.campaign}</p>
        </div>
      )}

      <form onSubmit={handleValidate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Customer OTP Code</label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            value={otp}
            onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setError(''); setResult(null); }}
            className="input text-center text-2xl tracking-[0.5em] font-bold"
            autoFocus
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">
            <AlertCircle size={15} className="shrink-0" /> {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
          className="w-full btn-primary btn-lg disabled:opacity-50"
        >
          {loading ? <><Loader2 size={16} className="animate-spin" /> Validating…</> : 'Validate Reward'}
        </button>
      </form>
    </div>
  );
}
