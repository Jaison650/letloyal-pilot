'use client';
import { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { TrendingUp, Users, Gift, Target, RefreshCw } from 'lucide-react';
import type { AnalyticsData } from '@/app/api/merchants/[slug]/analytics/route';

function StatPill({ label, value, icon: Icon, color }: {
  label: string; value: string | number; icon: React.ElementType; color: string;
}) {
  return (
    <div className="card flex items-center gap-3 py-4">
      <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: color + '18' }}>
        <Icon size={18} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="font-black text-xl text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-400 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function AnalyticsCharts({ merchantSlug }: { merchantSlug: string }) {
  const [data,      setData]      = useState<AnalyticsData | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(showSpinner = true) {
    if (showSpinner) setRefreshing(true);
    try {
      const res  = await fetch(`/api/merchants/${merchantSlug}/analytics`);
      const json = await res.json();
      if (res.ok) setData(json.analytics);
    } catch { /* noop */ }
    finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(false); }, [merchantSlug]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="card h-24 animate-pulse bg-gray-50" />)}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card text-center py-10">
        <p className="text-gray-400 text-sm">No analytics data yet. Share your QR code to get started.</p>
      </div>
    );
  }

  const chartData = data.daily_scans.map(d => ({
    ...d,
    label: shortDate(d.date),
    scans: Number(d.scans),
    spend: Math.round(Number(d.spend) * 100) / 100,
  }));

  return (
    <div className="space-y-6">
      {/* Refresh button */}
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-xl text-gray-900">Analytics</h2>
        <button
          onClick={() => load()}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-teal-600 transition-colors"
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* KPI pills */}
      <div className="grid grid-cols-2 gap-3">
        <StatPill label="Total Customers" value={data.total_customers}     icon={Users}     color="#0d9488" />
        <StatPill label="Scans (30 days)" value={data.total_scans_30d}    icon={TrendingUp} color="#6366f1" />
        <StatPill label="Total Redeemed"  value={data.total_redemptions}  icon={Gift}       color="#f59e0b" />
        <StatPill label="Avg Visits/Customer" value={data.avg_visits_per_customer} icon={Target} color="#ec4899" />
      </div>

      {/* Scans over 30 days */}
      <div className="card space-y-3">
        <h3 className="font-bold text-gray-900">Daily Scans — Last 30 Days</h3>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#0d9488" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              interval={6}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }}
              formatter={(v: number) => [v, 'Scans']}
            />
            <Area
              type="monotone"
              dataKey="scans"
              stroke="#0d9488"
              strokeWidth={2}
              fill="url(#scanGrad)"
              dot={false}
              activeDot={{ r: 4, fill: '#0d9488' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Campaign performance */}
      {data.campaign_performance.length > 0 && (
        <div className="card space-y-3">
          <h3 className="font-bold text-gray-900">Campaign Performance</h3>
          <ResponsiveContainer width="100%" height={Math.max(120, data.campaign_performance.length * 50)}>
            <BarChart
              layout="vertical"
              data={data.campaign_performance}
              margin={{ top: 0, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={90}
                tick={{ fontSize: 10, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', fontSize: 12 }}
              />
              <Bar dataKey="participants" fill="#0d9488" radius={[0, 6, 6, 0]} name="Members" />
              <Bar dataKey="redemptions"  fill="#5eead4" radius={[0, 6, 6, 0]} name="Redeemed" />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-teal-600 inline-block" /> Members</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-teal-300 inline-block" /> Redeemed</span>
          </div>
        </div>
      )}

      {/* Highlights */}
      {(data.top_campaign || data.top_day) && (
        <div className="card space-y-3">
          <h3 className="font-bold text-gray-900">Highlights</h3>
          {data.top_campaign && (
            <div className="flex items-start gap-3 bg-teal-50 rounded-xl px-4 py-3">
              <span className="text-lg">🏆</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">Top Campaign</p>
                <p className="text-xs text-gray-500 mt-0.5">{data.top_campaign}</p>
              </div>
            </div>
          )}
          {data.top_day && (
            <div className="flex items-start gap-3 bg-purple-50 rounded-xl px-4 py-3">
              <span className="text-lg">📅</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">Busiest Day</p>
                <p className="text-xs text-gray-500 mt-0.5">{shortDate(data.top_day)}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
