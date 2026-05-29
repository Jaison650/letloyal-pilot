'use client';
import { useState, useEffect, useCallback } from 'react';
import { Search, Users, Star, RefreshCw } from 'lucide-react';
import ProgressBar from '@/components/ui/ProgressBar';
import type { CustomerRow } from '@/app/api/merchants/[slug]/customers/route';

function maskContact(email: string | null, phone: string | null): string {
  if (phone) return phone.slice(0, 4) + ' *** ' + phone.slice(-2);
  if (email) return email.slice(0, 3) + '***@***';
  return '—';
}

interface CustomersListProps {
  merchantSlug: string;
}

export default function CustomersList({ merchantSlug }: CustomersListProps) {
  const [customers,  setCustomers]  = useState<CustomerRow[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search,     setSearch]     = useState('');

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else        setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (search) params.set('q', search);
      const res  = await fetch(`/api/merchants/${merchantSlug}/customers?${params}`);
      const data = await res.json();
      if (res.ok) setCustomers(data.customers);
    } catch { /* noop */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [merchantSlug, search]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-gray-900">Customers</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {loading ? '…' : `${customers.length} enrolled customer${customers.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-teal-600 transition-colors mt-1"
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email or phone…"
          className="input pl-11"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="card h-24 animate-pulse bg-gray-50" />)}
        </div>
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center gap-4">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center">
            <Users size={28} className="text-teal-600 opacity-50" />
          </div>
          <p className="font-bold text-lg text-gray-900">No customers yet</p>
          <p className="text-gray-500 text-sm max-w-xs">Share your QR code to start enrolling customers in your loyalty programme.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {customers.map((c, i) => {
            const progress  = c.campaign_type === 'stamp' ? c.stamp_count : c.points_balance;
            const pct       = Math.min(100, Math.round((progress / c.reward_threshold) * 100));
            const isReady   = progress >= c.reward_threshold;

            return (
              <div key={`${c.customer_id}-${c.campaign_id}-${i}`} className="card space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center shrink-0 text-teal-700 font-bold text-sm">
                      {(c.first_name?.[0] ?? c.email?.[0] ?? '?').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {c.first_name ? `${c.first_name} ${c.last_name ?? ''}`.trim() : maskContact(c.email, c.phone_number)}
                      </p>
                      <p className="text-xs text-gray-400 truncate">{maskContact(c.email, c.phone_number)}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-black text-xl text-gray-900">{progress}</p>
                    <p className="text-xs text-gray-400">/ {c.reward_threshold} {c.campaign_type === 'stamp' ? 'stamps' : 'pts'}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-400 mb-1.5 flex justify-between">
                    <span>{c.campaign_name}</span>
                    {isReady && (
                      <span className="flex items-center gap-1 text-amber-500 font-bold">
                        <Star size={10} fill="currentColor" /> Ready to redeem!
                      </span>
                    )}
                  </p>
                  <ProgressBar value={pct} height="sm" />
                </div>

                <p className="text-xs text-gray-300">
                  Enrolled {new Date(c.enrolled_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })}
                  {c.cycle_number > 1 && <> · Cycle {c.cycle_number}</>}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
