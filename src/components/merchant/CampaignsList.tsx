'use client';
import { useState } from 'react';
import {
  Target, PauseCircle, PlayCircle, Copy, Pencil, Plus, Trash2,
  Users, Gift, Calendar,
} from 'lucide-react';
import Badge from '@/components/ui/Badge';
import ProgressBar from '@/components/ui/ProgressBar';
import CampaignForm from '@/components/merchant/CampaignForm';
import type { CampaignRow } from '@/lib/merchants';

const TABS = [
  { label: 'All',    value: 'all'    },
  { label: 'Active', value: 'active' },
  { label: 'Paused', value: 'paused' },
  { label: 'Ended',  value: 'ended'  },
  { label: 'Draft',  value: 'draft'  },
] as const;

type Tab = typeof TABS[number]['value'];

interface CampaignsListProps {
  initialCampaigns: CampaignRow[];
  merchantSlug:     string;
  brandColor:       string;
  totalCount:       number;
  activeCount:      number;
}

function formatDate(d: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
}

export default function CampaignsList({
  initialCampaigns, merchantSlug, brandColor, totalCount, activeCount,
}: CampaignsListProps) {
  const [campaigns, setCampaigns]     = useState<CampaignRow[]>(initialCampaigns);
  const [tab,       setTab]           = useState<Tab>('all');
  const [formOpen,  setFormOpen]      = useState(false);
  const [editTarget, setEditTarget]   = useState<CampaignRow | null>(null);
  const [toast,     setToast]         = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [busy,      setBusy]          = useState<string | null>(null); // campaignId during async actions

  const filtered = tab === 'all'
    ? campaigns
    : campaigns.filter(c => c.status === tab);

  function showToast(msg: string, type: 'success' | 'error' = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openCreate() { setEditTarget(null); setFormOpen(true); }
  function openEdit(c: CampaignRow) { setEditTarget(c); setFormOpen(true); }
  function closeForm() { setFormOpen(false); setEditTarget(null); }

  function onSaved(saved: CampaignRow) {
    setCampaigns(prev => {
      const idx = prev.findIndex(c => c.id === saved.id);
      if (idx === -1) return [saved, ...prev];
      const next = [...prev];
      next[idx] = saved;
      return next;
    });
    closeForm();
    showToast(editTarget ? 'Campaign updated!' : 'Campaign launched!');
  }

  async function changeStatus(c: CampaignRow, status: 'active' | 'paused' | 'ended') {
    setBusy(c.id);
    try {
      const res = await fetch(
        `/api/merchants/${merchantSlug}/campaigns/${c.id}/status`,
        { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) },
      );
      const data = await res.json();
      if (!res.ok) { showToast(data.error ?? 'Failed.', 'error'); return; }
      setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status } : x));
      showToast(status === 'paused' ? 'Campaign paused.' : status === 'active' ? 'Campaign resumed.' : 'Campaign ended.');
    } catch { showToast('Network error.', 'error'); }
    finally   { setBusy(null); }
  }

  async function duplicate(c: CampaignRow) {
    setBusy(c.id + '-dup');
    try {
      const payload = {
        name:                      `${c.name} (copy)`,
        description:               c.description,
        campaign_type:             c.campaign_type,
        reward_threshold:          c.reward_threshold,
        reward_value:              c.reward_value,
        start_date:                null,
        end_date:                  null,
        daily_limit_per_customer:  c.daily_limit_per_customer,
        min_spend_per_transaction: c.min_spend_per_transaction,
        points_per_euro:           c.points_per_euro,
        terms:                     c.rules ? (() => { try { return JSON.parse(c.rules!).terms; } catch { return null; } })() : null,
      };
      const res  = await fetch(`/api/merchants/${merchantSlug}/campaigns`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error ?? 'Failed.', 'error'); return; }
      const newC: CampaignRow = { ...c, id: data.id, name: payload.name, status: 'active', participants_count: 0, redemptions_count: 0 };
      setCampaigns(prev => [newC, ...prev]);
      showToast('Campaign duplicated!');
    } catch { showToast('Network error.', 'error'); }
    finally   { setBusy(null); }
  }

  async function deleteCampaign(c: CampaignRow) {
    if (!confirm(`Delete "${c.name}"? This cannot be undone.`)) return;
    setBusy(c.id + '-del');
    try {
      const res = await fetch(`/api/merchants/${merchantSlug}/campaigns/${c.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) { showToast(data.error ?? 'Failed.', 'error'); return; }
      setCampaigns(prev => prev.filter(x => x.id !== c.id));
      showToast('Campaign deleted.');
    } catch { showToast('Network error.', 'error'); }
    finally   { setBusy(null); }
  }

  const statusBadge: Record<string, Parameters<typeof Badge>[0]['variant']> = {
    active: 'active', paused: 'paused', ended: 'ended', draft: 'draft',
  };

  return (
    <>
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-2xl shadow-lg text-sm font-semibold animate-fade-in ${
          toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-teal-600 text-white'
        }`}>
          {toast.msg}
        </div>
      )}

      {formOpen && (
        <CampaignForm
          merchantSlug={merchantSlug}
          campaign={editTarget}
          onClose={closeForm}
          onSaved={onSaved}
        />
      )}

      {/* Page header */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl lg:text-3xl text-gray-900">Campaigns</h1>
          <p className="text-gray-500 mt-1">
            {totalCount} campaign{totalCount !== 1 ? 's' : ''} · {activeCount} active
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary btn-md shrink-0">
          <Plus size={16} /> New Campaign
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6">
        {TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`shrink-0 px-5 py-2 rounded-full text-sm font-semibold transition-colors min-h-[40px] ${
              tab === t.value
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {t.label}
            {t.value !== 'all' && (
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                tab === t.value ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-400'
              }`}>
                {campaigns.filter(c => c.status === t.value).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center">
            <Target size={28} className="text-teal-600 opacity-50" />
          </div>
          <div>
            <p className="font-bold text-lg text-gray-900">
              {tab === 'all' ? 'No campaigns yet' : `No ${tab} campaigns`}
            </p>
            <p className="text-gray-500 text-sm mt-1 max-w-xs">
              {tab === 'all'
                ? 'Create your first loyalty campaign to start rewarding customers.'
                : `You have no ${tab} campaigns right now.`}
            </p>
          </div>
          {tab === 'all' && (
            <button onClick={openCreate} className="btn-primary btn-md mt-2">
              <Plus size={16} /> Create First Campaign
            </button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map(c => {
            const rate    = c.participants_count > 0
              ? Math.round((c.redemptions_count / c.participants_count) * 100)
              : 0;
            const isBusy  = busy === c.id || busy === c.id + '-dup' || busy === c.id + '-del';
            const canEdit = c.status !== 'ended';

            return (
              <div key={c.id} className={`card space-y-4 transition-opacity ${isBusy ? 'opacity-60 pointer-events-none' : ''}`}>

                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-lg truncate">{c.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">{c.reward_value}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 items-end shrink-0">
                    <Badge variant={statusBadge[c.status] ?? 'info'}>
                      {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                    </Badge>
                    <Badge variant={c.campaign_type === 'stamp' ? 'stamp' : 'points'}>
                      <Target size={9} /> {c.campaign_type === 'stamp' ? 'Stamps' : 'Points'}
                    </Badge>
                  </div>
                </div>

                {/* Reward info */}
                <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">{c.reward_threshold}</span>{' '}
                  {c.campaign_type === 'stamp' ? 'stamps' : 'points'}{' '}
                  → <span className="text-teal-600 font-semibold">{c.reward_value}</span>
                  {c.campaign_type === 'points' && c.points_per_euro && (
                    <span className="text-xs text-gray-400 ml-2">({c.points_per_euro} pts/€)</span>
                  )}
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3 bg-gray-50 rounded-xl p-4">
                  <div className="text-center">
                    <p className="text-xl font-bold text-teal-600">{c.participants_count}</p>
                    <p className="text-xs text-gray-400 mt-0.5 flex items-center justify-center gap-1">
                      <Users size={9} /> Members
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold text-teal-400">{c.redemptions_count}</p>
                    <p className="text-xs text-gray-400 mt-0.5 flex items-center justify-center gap-1">
                      <Gift size={9} /> Redeemed
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold text-gray-900">{rate}%</p>
                    <p className="text-xs text-gray-400 mt-0.5">Rate</p>
                  </div>
                </div>

                {/* Progress + dates */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-gray-500 font-medium">
                    <span>Threshold: {c.reward_threshold} {c.campaign_type === 'stamp' ? 'stamps' : 'pts'}</span>
                    {(c.start_date || c.end_date) && (
                      <span className="flex items-center gap-1">
                        <Calendar size={9} />
                        {formatDate(c.start_date)} {c.end_date ? `→ ${formatDate(c.end_date)}` : ''}
                      </span>
                    )}
                  </div>
                  <ProgressBar value={Math.min(100, rate)} height="sm" />
                </div>

                {/* Actions */}
                <div className="flex gap-1 pt-1 border-t border-gray-200 flex-wrap">
                  {canEdit && (
                    <button
                      onClick={() => openEdit(c)}
                      className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-gray-600 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                  )}

                  {c.status === 'active' && (
                    <button
                      onClick={() => changeStatus(c, 'paused')}
                      className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                    >
                      <PauseCircle size={12} /> Pause
                    </button>
                  )}

                  {c.status === 'paused' && (
                    <button
                      onClick={() => changeStatus(c, 'active')}
                      className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    >
                      <PlayCircle size={12} /> Resume
                    </button>
                  )}

                  {c.status !== 'ended' && (
                    <button
                      onClick={() => changeStatus(c, 'ended')}
                      className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      End
                    </button>
                  )}

                  <button
                    onClick={() => duplicate(c)}
                    className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-gray-600 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                  >
                    <Copy size={12} /> Duplicate
                  </button>

                  {c.participants_count === 0 && (
                    <button
                      onClick={() => deleteCampaign(c)}
                      className="flex items-center gap-1 px-3 py-2 text-xs font-semibold text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-auto"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
