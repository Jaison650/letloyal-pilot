'use client';
import { useState, useEffect, useCallback } from 'react';
import { Search, Building2, CheckCircle2, XCircle, AlertCircle, RefreshCw, ExternalLink } from 'lucide-react';

interface Merchant {
  id:             string;
  email:          string;
  status:         string;
  email_verified: boolean;
  slug:           string;
  business_name:  string | null;
  plan_tier:      string;
  setup_complete: boolean;
  created_at:     string;
  campaign_count: number;
  customer_count: number;
}

const STATUS_OPTS = ['', 'active', 'pending', 'suspended'];
const PLAN_OPTS   = ['starter', 'growth', 'pro'];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active:    'bg-green-900/40 text-green-400 border-green-700/40',
    pending:   'bg-yellow-900/40 text-yellow-400 border-yellow-700/40',
    suspended: 'bg-red-900/40 text-red-400 border-red-700/40',
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${map[status] ?? 'bg-gray-700 text-gray-400 border-gray-600'}`}>
      {status}
    </span>
  );
}

export default function MerchantsTable() {
  const [merchants,  setMerchants]  = useState<Merchant[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search,     setSearch]     = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [toast,      setToast]      = useState('');
  const [busy,       setBusy]       = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else        setRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (search)       params.set('q',      search);
      if (statusFilter) params.set('status', statusFilter);
      const res  = await fetch(`/api/admin/merchants?${params}`);
      const data = await res.json();
      if (res.ok) setMerchants(data.merchants);
    } catch { /* noop */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function updateMerchant(id: string, patch: { status?: string; plan_tier?: string }) {
    setBusy(id);
    try {
      const res  = await fetch(`/api/admin/merchants/${id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error ?? 'Failed'); return; }
      setMerchants(prev => prev.map(m => {
        if (m.id !== id) return m;
        return {
          ...m,
          ...(patch.status    ? { status:    patch.status }    : {}),
          ...(patch.plan_tier ? { plan_tier: patch.plan_tier } : {}),
        };
      }));
      showToast('Updated!');
    } catch {
      showToast('Network error.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-5 py-3 bg-teal-600 text-white rounded-2xl text-sm font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Merchants</h1>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-teal-400 transition-colors"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search merchants…"
            className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-4 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-teal-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-teal-500"
        >
          <option value="">All statuses</option>
          {STATUS_OPTS.filter(Boolean).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">
          {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-800 rounded-xl animate-pulse" />)}
        </div>
      ) : merchants.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Building2 size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No merchants found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {merchants.map(m => {
            const isBusy = busy === m.id;
            return (
              <div
                key={m.id}
                className={`bg-gray-800 rounded-2xl p-4 border border-gray-700 transition-opacity ${isBusy ? 'opacity-60' : ''}`}
              >
                <div className="flex flex-wrap items-start gap-4 justify-between">
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-white truncate">
                        {m.business_name || m.email}
                      </p>
                      <StatusBadge status={m.status} />
                      {m.email_verified
                        ? <CheckCircle2 size={13} className="text-green-400" aria-label="Email verified" />
                        : <AlertCircle  size={13} className="text-yellow-400" aria-label="Email not verified" />
                      }
                      {!m.setup_complete && (
                        <span className="text-[10px] bg-gray-700 text-gray-400 px-2 py-0.5 rounded-full">Setup incomplete</span>
                      )}
                    </div>
                    <p className="text-gray-400 text-xs mt-0.5">{m.email} · /{m.slug}</p>
                    <div className="flex gap-3 mt-1.5 text-xs text-gray-500">
                      <span>{m.campaign_count} campaigns</span>
                      <span>{m.customer_count} customers</span>
                      <span>{new Date(m.created_at).toLocaleDateString('en-GB')}</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {/* Plan selector */}
                    <select
                      value={m.plan_tier}
                      onChange={e => updateMerchant(m.id, { plan_tier: e.target.value })}
                      disabled={isBusy}
                      className="bg-gray-700 border border-gray-600 rounded-lg px-2 py-1.5 text-white text-xs focus:outline-none focus:border-teal-500"
                    >
                      {PLAN_OPTS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>

                    {/* Status toggle */}
                    {m.status === 'active' ? (
                      <button
                        onClick={() => updateMerchant(m.id, { status: 'suspended' })}
                        disabled={isBusy}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50 text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        <XCircle size={12} /> Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => updateMerchant(m.id, { status: 'active' })}
                        disabled={isBusy}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-900/30 text-green-400 hover:bg-green-900/50 text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        <CheckCircle2 size={12} /> Activate
                      </button>
                    )}

                    {/* Open store */}
                    <a
                      href={`/store/${m.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 text-gray-500 hover:text-teal-400 transition-colors"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-gray-600 text-xs text-right">{merchants.length} merchants</p>
    </div>
  );
}
