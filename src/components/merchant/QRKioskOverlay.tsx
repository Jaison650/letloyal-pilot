'use client';
import { useState, useEffect } from 'react';
import { X, Gift, Smartphone, Trophy, ShieldCheck } from 'lucide-react';
import MilestoneSteps from '@/components/ui/MilestoneSteps';
import OfferRules from '@/components/ui/OfferRules';

interface QRKioskOverlayProps {
  isOpen:             boolean;
  onClose:            () => void;
  qrDataUrl:          string;
  merchantName:       string;
  merchantSlug:       string;
  campaignId:         string;
  logoUrl:            string | null;
  brandColor:         string;
  rewardDescription:  string;
  campaignType:       'stamp' | 'points';
  rewardThreshold:    number;
}

export default function QRKioskOverlay({
  isOpen, onClose, qrDataUrl, merchantName, merchantSlug, campaignId,
  logoUrl, brandColor, rewardDescription, campaignType, rewardThreshold,
}: QRKioskOverlayProps) {
  const [rules, setRules] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen || !campaignId) return;
    fetch(`/api/merchants/${merchantSlug}/campaigns/${campaignId}/rules`)
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data?.rules)) setRules(data.rules);
      })
      .catch(() => { /* rules are optional */ });
  }, [isOpen, merchantSlug, campaignId]);

  if (!isOpen) return null;

  const showSteps = rewardThreshold <= 12;
  const earnLabel = campaignType === 'stamp'
    ? `Visit ${rewardThreshold} times to earn your reward`
    : `Spend €${rewardThreshold} to earn your reward`;

  return (
    <div className="fixed inset-0 z-[60] flex items-stretch md:items-center justify-center">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />

      <div className="relative w-full md:max-w-sm md:mx-4 md:rounded-3xl md:max-h-[92dvh] bg-white flex flex-col overflow-hidden shadow-2xl animate-slide-up">

        {/* Branded header */}
        <div
          className="px-6 pt-10 pb-7 text-white text-center shrink-0 relative"
          style={{ background: `linear-gradient(145deg, ${brandColor}dd 0%, ${brandColor} 100%)` }}
        >
          <button
            onClick={onClose}
            className="absolute right-4 top-4 p-2 rounded-full bg-white/20 hover:bg-white/35 transition-colors"
            aria-label="Close"
          >
            <X size={18} className="text-white" />
          </button>

          {/* Merchant logo */}
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-3 overflow-hidden flex items-center justify-center bg-white/25"
          >
            {logoUrl ? (
              <img src={logoUrl} alt={merchantName} className="w-full h-full object-cover" />
            ) : (
              <span className="text-white font-bold text-2xl">{merchantName.charAt(0)}</span>
            )}
          </div>

          <h2 className="font-bold text-xl leading-tight">{merchantName}</h2>
          <p className="text-white/80 text-xs mt-1 font-medium uppercase tracking-widest">Loyalty Rewards Program</p>

          <div className="mt-4 inline-flex items-center gap-2 bg-white/20 border border-white/30 rounded-2xl px-4 py-2.5 text-left max-w-xs">
            <Gift size={16} className="text-white shrink-0" />
            <div>
              <p className="text-[10px] font-semibold text-white/70 uppercase tracking-wide">Earn this reward</p>
              <p className="font-bold text-sm text-white leading-tight">{rewardDescription}</p>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="px-6 py-6 space-y-7">

            {/* QR Code */}
            <div className="flex flex-col items-center">
              <div
                className="rounded-2xl p-3.5"
                style={{ background: `${brandColor}0c`, border: `2px solid ${brandColor}28` }}
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Loyalty QR Code" className="w-52 h-52 rounded-xl block" />
                ) : (
                  <div className="w-52 h-52 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400">
                    <p className="text-sm">No active QR</p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-gray-600">
                <Trophy size={13} style={{ color: brandColor }} />
                <span>{earnLabel}</span>
              </div>

              {showSteps && (
                <div className="mt-3 w-full flex justify-center">
                  <MilestoneSteps current={0} total={rewardThreshold} color={brandColor} size="md" />
                </div>
              )}

              <div
                className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold"
                style={{ background: `${brandColor}18`, color: brandColor }}
              >
                <Smartphone size={15} />
                Point your camera here — free to join!
              </div>

              <p className="text-xs text-gray-400 mt-2">1&nbsp;Scan · 2&nbsp;Create account · 3&nbsp;Earn &amp; redeem</p>
            </div>

            {/* Offer rules */}
            {rules.length > 0 && (
              <OfferRules rules={rules} mode="accordion" color={brandColor} title="Terms &amp; Conditions" />
            )}

            {/* Footer */}
            <div className="text-center space-y-1 pb-2">
              <div className="flex items-center justify-center gap-1.5 text-[10px] text-gray-400">
                <ShieldCheck size={11} />
                <span>Secure · No credit card required · Cancel anytime</span>
              </div>
              <p className="text-[10px] text-gray-400">Powered by <strong className="text-teal-600">LetLoyal</strong></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
