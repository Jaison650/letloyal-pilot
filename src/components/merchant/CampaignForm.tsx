'use client';
import { useState, useEffect } from 'react';
import { X, Target, Stamp, Coins, AlertCircle, CheckCircle2, Loader2, Info } from 'lucide-react';
import type { CampaignRow } from '@/lib/merchants';

interface CampaignFormProps {
  merchantSlug: string;
  campaign?:    CampaignRow | null;    // if set → edit mode
  onClose:      () => void;
  onSaved:      (campaign: CampaignRow) => void;
}

const DEFAULT_STAMP = {
  name:                       '',
  description:                '',
  campaign_type:              'stamp' as const,
  reward_threshold:           10,
  reward_value:               '',
  start_date:                 '',
  end_date:                   '',
  daily_limit_per_customer:   '',
  min_spend_per_transaction:  '',
  points_per_euro:            '1',
  terms:                      '',
};

function parseRulesTerms(rulesJson: string | null): string {
  if (!rulesJson) return '';
  try {
    const parsed = JSON.parse(rulesJson);
    return parsed.terms ?? '';
  } catch { return ''; }
}

export default function CampaignForm({ merchantSlug, campaign, onClose, onSaved }: CampaignFormProps) {
  const isEdit = !!campaign;

  const [form, setForm] = useState(() => {
    if (campaign) {
      return {
        name:                      campaign.name,
        description:               campaign.description ?? '',
        campaign_type:             campaign.campaign_type,
        reward_threshold:          campaign.reward_threshold,
        reward_value:              campaign.reward_value ?? '',
        start_date:                campaign.start_date?.slice(0, 10) ?? '',
        end_date:                  campaign.end_date?.slice(0, 10)   ?? '',
        daily_limit_per_customer:  campaign.daily_limit_per_customer  ? String(campaign.daily_limit_per_customer)  : '',
        min_spend_per_transaction: campaign.min_spend_per_transaction ? String(campaign.min_spend_per_transaction) : '',
        points_per_euro:           campaign.points_per_euro           ? String(campaign.points_per_euro)           : '1',
        terms:                     parseRulesTerms(campaign.rules),
      };
    }
    return DEFAULT_STAMP;
  });

  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState('');

  // Trap scroll when open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  function set(field: string, value: string | number) {
    setForm(f => ({ ...f, [field]: value }));
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url    = isEdit
        ? `/api/merchants/${merchantSlug}/campaigns/${campaign!.id}`
        : `/api/merchants/${merchantSlug}/campaigns`;
      const method = isEdit ? 'PUT' : 'POST';

      const res  = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...form,
          reward_threshold:          Number(form.reward_threshold),
          daily_limit_per_customer:  form.daily_limit_per_customer  ? Number(form.daily_limit_per_customer)  : null,
          min_spend_per_transaction: form.min_spend_per_transaction ? Number(form.min_spend_per_transaction) : null,
          points_per_euro:           form.campaign_type === 'points' ? Number(form.points_per_euro) : null,
          start_date:                form.start_date || null,
          end_date:                  form.end_date   || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Failed to save campaign.'); return; }

      // Build an optimistic CampaignRow to return
      const saved: CampaignRow = {
        id:                        isEdit ? campaign!.id : data.id,
        merchant_id:               '',
        name:                      form.name,
        description:               form.description || null,
        campaign_type:             form.campaign_type,
        status:                    isEdit ? campaign!.status : 'active',
        reward_threshold:          Number(form.reward_threshold),
        reward_value:              form.reward_value || null,
        start_date:                form.start_date || null,
        end_date:                  form.end_date   || null,
        daily_limit_per_customer:  form.daily_limit_per_customer  ? Number(form.daily_limit_per_customer)  : null,
        min_spend_per_transaction: form.min_spend_per_transaction ? Number(form.min_spend_per_transaction) : null,
        points_per_euro:           form.campaign_type === 'points' ? Number(form.points_per_euro) : null,
        rules:                     form.terms ? JSON.stringify({ terms: form.terms }) : null,
        participants_count:        isEdit ? campaign!.participants_count : 0,
        redemptions_count:         isEdit ? campaign!.redemptions_count  : 0,
      };
      onSaved(saved);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const isStamp  = form.campaign_type === 'stamp';
  const isPoints = form.campaign_type === 'points';

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer panel — slides in from right */}
      <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white flex flex-col shadow-2xl animate-slide-up">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200 shrink-0">
          <div>
            <h2 className="font-bold text-xl text-gray-900">
              {isEdit ? 'Edit Campaign' : 'New Campaign'}
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {isEdit ? 'Update your loyalty campaign settings' : 'Create a loyalty rewards campaign'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Form body */}
        <form id="campaign-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-6">

          {/* Campaign type — only selectable when creating */}
          {!isEdit && (
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700">Campaign Type</label>
              <div className="grid grid-cols-2 gap-3">
                {([
                  {
                    type: 'stamp', icon: <Stamp size={20} />,
                    label: 'Stamp Card',
                    desc:  'Customer collects stamps on each visit',
                  },
                  {
                    type: 'points', icon: <Coins size={20} />,
                    label: 'Points / Spend',
                    desc:  'Customer earns points based on amount spent',
                  },
                ] as const).map(({ type, icon, label, desc }) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => set('campaign_type', type)}
                    className={`flex flex-col items-start gap-2 p-4 rounded-2xl border-2 text-left transition-all ${
                      form.campaign_type === type
                        ? 'border-teal-600 bg-teal-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className={form.campaign_type === type ? 'text-teal-600' : 'text-gray-400'}>{icon}</span>
                    <div>
                      <p className={`font-semibold text-sm ${form.campaign_type === type ? 'text-teal-700' : 'text-gray-900'}`}>{label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-gray-700">Campaign Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder={isStamp ? 'e.g. Coffee Loyalty Card' : 'e.g. Spend & Save'}
              className="input"
              maxLength={120}
              required
            />
          </div>

          {/* Reward */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-gray-700">Reward Description <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.reward_value}
              onChange={e => set('reward_value', e.target.value)}
              placeholder={isStamp ? 'e.g. Free coffee of your choice' : 'e.g. €5 discount voucher'}
              className="input"
              maxLength={200}
              required
            />
            <p className="text-xs text-gray-400">Shown to customers as what they&apos;ll earn.</p>
          </div>

          {/* Threshold */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-gray-700">
              {isStamp ? 'Stamps Required' : 'Points Required'} <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={form.reward_threshold}
                onChange={e => set('reward_threshold', Number(e.target.value))}
                min={1}
                max={999}
                className="input w-28"
                required
              />
              <p className="text-sm text-gray-500">
                {isStamp
                  ? `Customer visits ${form.reward_threshold} times → reward unlocked`
                  : `Customer earns ${form.reward_threshold} points → reward unlocked`}
              </p>
            </div>
          </div>

          {/* Points-specific fields */}
          {isPoints && (
            <div className="space-y-4 bg-purple-50 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-purple-700">
                <Info size={14} />
                <p className="text-xs font-semibold">Points campaign settings</p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-gray-700">Points per €1 spent <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  value={form.points_per_euro}
                  onChange={e => set('points_per_euro', e.target.value)}
                  min="0.1"
                  step="0.1"
                  placeholder="1"
                  className="input w-28"
                  required={isPoints}
                />
                <p className="text-xs text-gray-500">
                  e.g. set 2 → customer spending €10 earns 20 points
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-gray-700">Minimum spend per visit (€)</label>
                <input
                  type="number"
                  value={form.min_spend_per_transaction}
                  onChange={e => set('min_spend_per_transaction', e.target.value)}
                  min="0"
                  step="0.50"
                  placeholder="Optional"
                  className="input w-36"
                />
              </div>
            </div>
          )}

          {/* Optional settings */}
          <div className="space-y-4">
            <p className="text-sm font-semibold text-gray-700">Optional Settings</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600">Start Date</label>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={e => set('start_date', e.target.value)}
                  className="input text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600">End Date</label>
                <input
                  type="date"
                  value={form.end_date}
                  onChange={e => set('end_date', e.target.value)}
                  min={form.start_date || undefined}
                  className="input text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600">
                Daily {isStamp ? 'Stamp' : 'Point'} Limit per Customer
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={form.daily_limit_per_customer}
                  onChange={e => set('daily_limit_per_customer', e.target.value)}
                  min="1"
                  placeholder="No limit"
                  className="input w-28 text-sm"
                />
                <p className="text-xs text-gray-400">
                  {isStamp ? 'Stamps' : 'Points'} a customer can earn per day
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600">Terms &amp; Conditions (optional)</label>
              <textarea
                value={form.terms}
                onChange={e => set('terms', e.target.value)}
                placeholder="e.g. One reward per customer per month. Cannot be combined with other offers."
                className="input text-sm resize-none"
                rows={3}
                maxLength={500}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              <AlertCircle size={15} className="shrink-0 mt-0.5" /> {error}
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center gap-3 px-6 py-5 border-t border-gray-200 shrink-0">
          <button
            type="submit"
            form="campaign-form"
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {saving ? (
              <><Loader2 size={16} className="animate-spin" /> Saving…</>
            ) : isEdit ? (
              <><CheckCircle2 size={16} /> Save Changes</>
            ) : (
              <><Target size={16} /> Launch Campaign</>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
