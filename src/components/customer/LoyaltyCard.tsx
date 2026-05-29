'use client';
import { useState } from 'react';
import { Gift, Clock, CheckCircle2, Loader2, Star } from 'lucide-react';
import type { EnrolledCard } from '@/app/api/me/cards/route';

function StampGrid({ count, threshold, color }: { count: number; threshold: number; color: string }) {
  const cols = threshold <= 6 ? threshold : threshold <= 12 ? 6 : 7;
  return (
    <div
      className="grid gap-2 mt-3"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {Array.from({ length: threshold }).map((_, i) => (
        <div
          key={i}
          className={`aspect-square rounded-xl flex items-center justify-center text-xs font-bold transition-all ${
            i < count
              ? 'text-white shadow-sm'
              : 'bg-white/30 text-white/40'
          }`}
          style={i < count ? { backgroundColor: color } : {}}
        >
          {i < count ? <Star size={12} fill="white" /> : <Star size={12} />}
        </div>
      ))}
    </div>
  );
}

function OTPDisplay({ code, expiresAt }: { code: string; expiresAt: string }) {
  const [copied, setCopied] = useState(false);
  const expiry = new Date(expiresAt);
  const minsLeft = Math.max(0, Math.floor((expiry.getTime() - Date.now()) / 60000));

  function copy() {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="mt-3 bg-white/20 rounded-2xl p-4 text-center">
      <p className="text-white/80 text-xs font-semibold mb-2">Show this code to the merchant</p>
      <button
        onClick={copy}
        className="text-4xl font-black tracking-[0.3em] text-white hover:scale-105 transition-transform"
      >
        {code}
      </button>
      <p className="text-white/60 text-xs mt-2 flex items-center justify-center gap-1">
        <Clock size={10} />
        {copied ? 'Copied!' : `Expires in ~${minsLeft} min`}
      </p>
    </div>
  );
}

interface LoyaltyCardProps {
  card:      EnrolledCard;
  onRedeem?: (updatedCard: EnrolledCard) => void;
}

export default function LoyaltyCard({ card, onRedeem }: LoyaltyCardProps) {
  const [busy,      setBusy]      = useState(false);
  const [localCard, setLocalCard] = useState(card);

  const progress = localCard.campaign_type === 'stamp'
    ? localCard.stamp_count
    : localCard.points_balance;
  const threshold       = localCard.reward_threshold;
  const thresholdReached = progress >= threshold;
  const pct             = Math.min(100, Math.round((progress / threshold) * 100));
  const hasPendingOTP   = !!localCard.pending_otp && !!localCard.otp_expires_at;
  const color           = localCard.brand_color || '#0d9488';

  async function handleRedeem() {
    setBusy(true);
    try {
      const res  = await fetch(`/api/me/card/${localCard.campaign_id}/redeem`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? 'Failed'); return; }
      const updated: EnrolledCard = {
        ...localCard,
        pending_otp:    data.otp_code,
        otp_expires_at: data.otp_expires_at,
      };
      setLocalCard(updated);
      onRedeem?.(updated);
    } catch {
      alert('Network error.');
    } finally {
      setBusy(false);
    }
  }

  // Merchant logo or initial
  const initial = localCard.business_name?.[0]?.toUpperCase() ?? 'M';

  return (
    <div
      className="rounded-3xl p-5 text-white shadow-lg relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${color} 0%, ${color}cc 100%)` }}
    >
      {/* Decorative circle */}
      <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10" />
      <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-white/5" />

      {/* Header */}
      <div className="flex items-start justify-between relative">
        <div className="flex items-center gap-3">
          {localCard.logo_url ? (
            <img
              src={localCard.logo_url}
              alt={localCard.business_name}
              className="w-10 h-10 rounded-xl object-cover bg-white/20"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-lg">
              {initial}
            </div>
          )}
          <div>
            <p className="font-bold text-sm leading-tight">{localCard.business_name}</p>
            <p className="text-white/70 text-xs mt-0.5">{localCard.campaign_name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black">{progress}</p>
          <p className="text-white/60 text-xs">/ {threshold} {localCard.campaign_type === 'stamp' ? 'stamps' : 'pts'}</p>
        </div>
      </div>

      {/* Progress / stamps */}
      {localCard.campaign_type === 'stamp' && threshold <= 20 ? (
        <StampGrid count={localCard.stamp_count} threshold={threshold} color={color} />
      ) : (
        <div className="mt-4 relative">
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white/80 rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-white/60 text-xs">{pct}%</span>
            <span className="text-white/60 text-xs">
              {localCard.campaign_type === 'points'
                ? `${threshold - progress > 0 ? threshold - progress : 0} pts to go`
                : `${threshold - progress > 0 ? threshold - progress : 0} stamps to go`}
            </span>
          </div>
        </div>
      )}

      {/* Reward label */}
      <div className="mt-4 flex items-center gap-2 bg-white/15 rounded-xl px-3 py-2">
        <Gift size={13} className="shrink-0" />
        <p className="text-xs font-semibold truncate">{localCard.reward_value}</p>
      </div>

      {/* Redeem / OTP section */}
      {hasPendingOTP ? (
        <OTPDisplay code={localCard.pending_otp!} expiresAt={localCard.otp_expires_at!} />
      ) : thresholdReached ? (
        <div className="mt-3">
          <button
            onClick={handleRedeem}
            disabled={busy}
            className="w-full py-3 rounded-2xl bg-white text-teal-700 font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all disabled:opacity-60"
            style={{ color: color }}
          >
            {busy
              ? <><Loader2 size={16} className="animate-spin" /> Generating code…</>
              : <><CheckCircle2 size={16} /> Claim Your Reward</>}
          </button>
        </div>
      ) : null}
    </div>
  );
}
