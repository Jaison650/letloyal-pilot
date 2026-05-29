'use client';
import { useState } from 'react';
import { Download, FileText, Users, Activity, Loader2, CheckCircle2 } from 'lucide-react';

type ReportType = 'customers' | 'visits';

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape  = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(','),
    ...rows.map(r => headers.map(h => escape(r[h])).join(',')),
  ].join('\n');
}

function downloadCsv(data: string, filename: string) {
  const blob = new Blob(['﻿' + data], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface ReportsPanelProps {
  merchantSlug: string;
}

export default function ReportsPanel({ merchantSlug }: ReportsPanelProps) {
  const [loading, setLoading]     = useState<ReportType | null>(null);
  const [success, setSuccess]     = useState<ReportType | null>(null);
  const [visitDays, setVisitDays] = useState(90);
  const [error, setError]         = useState('');

  function showSuccess(type: ReportType) {
    setSuccess(type);
    setTimeout(() => setSuccess(null), 3000);
  }

  async function downloadReport(type: ReportType) {
    setLoading(type);
    setError('');
    try {
      const url = type === 'customers'
        ? `/api/merchants/${merchantSlug}/reports/customers`
        : `/api/merchants/${merchantSlug}/reports/visits?days=${visitDays}`;

      const res  = await fetch(url);
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Failed.'); return; }

      const rows   = data.rows as Record<string, unknown>[];
      const csv    = toCsv(rows);
      const stamp  = new Date().toISOString().slice(0, 10);
      const fname  = type === 'customers'
        ? `letloyal-customers-${stamp}.csv`
        : `letloyal-visits-${visitDays}d-${stamp}.csv`;

      downloadCsv(csv, fname);
      showSuccess(type);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(null);
    }
  }

  const REPORTS = [
    {
      type:    'customers' as const,
      icon:    Users,
      title:   'Customer Report',
      desc:    'All enrolled customers with stamp/point progress, join date, and contact info.',
      color:   'teal',
    },
    {
      type:    'visits' as const,
      icon:    Activity,
      title:   'Visit / Scan Report',
      desc:    `Last ${visitDays} days of individual scan and spend records.`,
      color:   'purple',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-teal-50 rounded-2xl flex items-center justify-center">
          <FileText size={18} className="text-teal-600" />
        </div>
        <div>
          <h2 className="font-bold text-xl text-gray-900">Reports</h2>
          <p className="text-gray-500 text-sm">Download your loyalty data as CSV</p>
        </div>
      </div>

      {/* Visit range selector */}
      <div className="card flex items-center gap-3">
        <p className="text-sm font-medium text-gray-700">Visit report range:</p>
        <div className="flex gap-2">
          {[30, 60, 90, 180].map(d => (
            <button
              key={d}
              onClick={() => setVisitDays(d)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                visitDays === d
                  ? 'bg-teal-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Report cards */}
      <div className="space-y-4">
        {REPORTS.map(({ type, icon: Icon, title, desc, color }) => {
          const isLoading = loading === type;
          const isSuccess = success === type;

          return (
            <div key={type} className="card space-y-4">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl bg-${color}-50 flex items-center justify-center shrink-0`}>
                  <Icon size={20} className={`text-${color}-600`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900">{title}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{desc}</p>
                </div>
              </div>

              <button
                onClick={() => downloadReport(type)}
                disabled={isLoading || !!loading}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${
                  isSuccess
                    ? 'bg-green-50 text-green-700 border-2 border-green-200'
                    : 'bg-teal-600 hover:bg-teal-700 text-white'
                } disabled:opacity-60`}
              >
                {isLoading ? (
                  <><Loader2 size={16} className="animate-spin" /> Generating…</>
                ) : isSuccess ? (
                  <><CheckCircle2 size={16} /> Downloaded!</>
                ) : (
                  <><Download size={16} /> Download CSV</>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card bg-gray-50 border-0">
        <p className="text-xs text-gray-400 leading-relaxed">
          Reports are exported as CSV files compatible with Excel, Google Sheets, and other
          spreadsheet tools. Customer contact data is included only for enrolled customers and is
          subject to your GDPR privacy policy.
        </p>
      </div>
    </div>
  );
}
