'use client';
import { useState } from 'react';
import { Target, ChevronDown, Users, Gift } from 'lucide-react';
import OfferRules from '@/components/ui/OfferRules';

interface Campaign {
  id:                 string;
  name:               string;
  campaign_type:      'stamp' | 'points';
  participants_count: number;
  redemptions_count:  number;
  reward_value:       string | null;
  reward_threshold:   number;
}

interface CampaignRulesCardProps {
  campaign:     Campaign;
  merchantSlug: string;
  brandColor:   string;
}

export default function CampaignRulesCard({ campaign, merchantSlug, brandColor }: CampaignRulesCardProps) {
  const [open,    setOpen]    = useState(false);
  const [rules,   setRules]   = useState<string[]>([]);
  const [loaded,  setLoaded]  = useState(false);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    if (!open && !loaded) {
      setLoading(true);
      try {
        const res  = await fetch(`/api/merchants/${merchantSlug}/campaigns/${campaign.id}/rules`);
        const data = await res.json();
        if (Array.isArray(data?.rules)) setRules(data.rules);
        setLoaded(true);
      } catch { /* silent */ } finally {
        setLoading(false);
      }
    }
    setOpen(o => !o);
  }

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={toggle}
        className="w-full flex items-center gap-2 p-3 sm:p-4 bg-gray-50 hover:bg-white transition-colors text-left min-w-0"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1 min-w-0">
            <p className="font-semibold text-sm truncate flex-1 min-w-0">{campaign.name}</p>
            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 text-teal-600">
              <Target size={8} /> {campaign.campaign_type === 'stamp' ? 'Stamps' : 'Points'}
            </span>
            <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-600">
              Active
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-600">
            <span className="flex items-center gap-0.5"><Users size={9} /> {campaign.participants_count}</span>
            <span className="text-gray-400">·</span>
            <span className="flex items-center gap-0.5"><Gift size={9} /> {campaign.redemptions_count} redeemed</span>
          </div>
        </div>
        <ChevronDown
          size={15}
          className="text-gray-400 shrink-0 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      {open && (
        <div className="px-4 pb-4 bg-white border-t border-gray-200">
          <div className="pt-3 space-y-2">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
              style={{ background: `${brandColor}10`, color: brandColor }}
            >
              <Gift size={14} />
              <span className="font-semibold">{campaign.reward_value ?? `Reward after ${campaign.reward_threshold} ${campaign.campaign_type === 'stamp' ? 'stamps' : 'points'}`}</span>
            </div>
            {loading && <p className="text-xs text-gray-400 py-2 text-center">Loading rules…</p>}
            {!loading && loaded && (
              <OfferRules rules={rules} mode="static" color={brandColor} title="Offer Terms" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
