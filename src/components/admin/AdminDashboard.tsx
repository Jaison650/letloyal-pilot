'use client';
import { useState } from 'react';
import { Building2, Users, Target, Activity, Gift, TrendingUp, RefreshCw, UserPlus } from 'lucide-react';

interface Stats {
  total_merchants:   number;
  active_merchants:  number;
  total_customers:   number;
  total_campaigns:   number;
  active_campaigns:  number;
  scans_today:       number;
  scans_this_week:   number;
  redemptions_total: number;
  new_merchants_30d: number;
  new_customers_30d: number;
}

interface StatCardProps {
  icon:       React.ElementType;
  label:      string;
  value:      number;
  sub?:       string;
  color:      string;
}

function StatCard({ icon: Icon, label, value, sub, color }: StatCardProps) {
  return (
    <div className="bg-gray-800 rounded-2xl p-5 border border-gray-700">
      <div className="flex items-start justify-between gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + '22' }}>
          <Icon size={18} style={{ color }} />
        </div>
        <p className="text-3xl font-black text-white">{value.toLocaleString()}</p>
      </div>
      <p className="text-gray-300 text-sm font-semibold mt-3">{label}</p>
      {sub && <p className="text-gray-500 text-xs mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard({ initialStats }: { initialStats: Stats }) {
  const [stats,      setStats]      = useState<Stats>(initialStats);
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const res  = await fetch('/api/admin/stats');
      const data = await res.json();
      if (res.ok) setStats(data.stats);
    } catch { /* noop */ }
    finally { setRefreshing(false); }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Platform Overview</h1>
          <p className="text-gray-400 text-sm mt-0.5">LetLoyal Pilot — Live Stats</p>
        </div>
        <button
          onClick={refresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-teal-400 transition-colors"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Merchants */}
      <section>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-3">Merchants</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard icon={Building2}  label="Total Merchants"   value={stats.total_merchants}   color="#0d9488" />
          <StatCard icon={Building2}  label="Active Merchants"  value={stats.active_merchants}   sub={`${stats.total_merchants - stats.active_merchants} pending/suspended`} color="#10b981" />
          <StatCard icon={UserPlus}   label="New (30 days)"     value={stats.new_merchants_30d} color="#6366f1" />
          <StatCard icon={Target}     label="Active Campaigns"  value={stats.active_campaigns}   sub={`${stats.total_campaigns} total`} color="#f59e0b" />
        </div>
      </section>

      {/* Customers */}
      <section>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-3">Customers</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard icon={Users}      label="Total Customers"   value={stats.total_customers}   color="#3b82f6" />
          <StatCard icon={UserPlus}   label="New (30 days)"     value={stats.new_customers_30d} color="#8b5cf6" />
          <StatCard icon={Activity}   label="Scans Today"       value={stats.scans_today}       color="#ec4899" />
          <StatCard icon={TrendingUp} label="Scans This Week"   value={stats.scans_this_week}   color="#14b8a6" />
        </div>
      </section>

      {/* Redemptions */}
      <section>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-3">Rewards</p>
        <div className="grid grid-cols-2 gap-3">
          <StatCard icon={Gift}       label="Total Redemptions" value={stats.redemptions_total} color="#f97316" />
          <StatCard icon={Target}     label="Total Campaigns"   value={stats.total_campaigns}   color="#a855f7" />
        </div>
      </section>

      {/* Quick links */}
      <div className="bg-gray-800 rounded-2xl p-5 border border-gray-700">
        <p className="text-gray-300 text-sm font-bold mb-3">Quick Actions</p>
        <div className="flex flex-wrap gap-2">
          <a
            href="/admin/merchants"
            className="px-4 py-2 bg-teal-600/20 text-teal-400 rounded-xl text-xs font-semibold hover:bg-teal-600/30 transition-colors"
          >
            Manage Merchants →
          </a>
          <a
            href="/admin/merchants?status=pending"
            className="px-4 py-2 bg-orange-500/20 text-orange-400 rounded-xl text-xs font-semibold hover:bg-orange-500/30 transition-colors"
          >
            Pending Approvals →
          </a>
        </div>
      </div>
    </div>
  );
}
