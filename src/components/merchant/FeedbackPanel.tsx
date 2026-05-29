'use client';
import { useEffect, useState } from 'react';
import { Star, MessageSquare, RefreshCw } from 'lucide-react';
import { timeAgo } from '@/lib/utils';

interface FeedbackItem {
  id:            string;
  rating:        number;
  comment:       string | null;
  campaign:      string | null;
  customer_name: string;
  created_at:    string;
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star
          key={s}
          size={13}
          className={s <= rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'}
        />
      ))}
    </div>
  );
}

export default function FeedbackPanel({ merchantSlug }: { merchantSlug: string }) {
  const [items,     setItems]     = useState<FeedbackItem[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [total,     setTotal]     = useState(0);
  const [loading,   setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(quiet = false) {
    if (quiet) setRefreshing(true);
    else        setLoading(true);
    try {
      const res  = await fetch(`/api/merchants/${merchantSlug}/feedback`);
      const data = await res.json();
      if (res.ok) {
        setItems(data.items);
        setAvgRating(data.avg_rating);
        setTotal(data.total);
      }
    } catch { /* noop */ }
    finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(); }, [merchantSlug]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-gray-900">Customer Feedback</h1>
          <p className="text-gray-500 mt-1 text-sm">{total} review{total !== 1 ? 's' : ''} received</p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-teal-600 transition-colors mt-1"
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Summary */}
      {total > 0 && (
        <div className="card flex items-center gap-5">
          <div className="text-center">
            <p className="text-5xl font-black text-gray-900">{avgRating.toFixed(1)}</p>
            <Stars rating={Math.round(avgRating)} />
            <p className="text-xs text-gray-400 mt-1">{total} reviews</p>
          </div>
          <div className="flex-1 space-y-1.5">
            {[5, 4, 3, 2, 1].map(star => {
              const count = items.filter(i => Math.round(i.rating) === star).length;
              const pct   = total > 0 ? (count / total) * 100 : 0;
              return (
                <div key={star} className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 w-3">{star}</span>
                  <Star size={10} className="text-amber-400 fill-amber-400 shrink-0" />
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-gray-400 w-5 text-right">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reviews */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="card h-20 animate-pulse bg-gray-50" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-center gap-4">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center">
            <MessageSquare size={28} className="text-teal-600 opacity-50" />
          </div>
          <p className="font-bold text-lg text-gray-900">No feedback yet</p>
          <p className="text-gray-500 text-sm max-w-xs">Customer reviews will appear here after they leave feedback on your store page.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.id} className="card space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-gray-900">{item.customer_name}</p>
                  {item.campaign && <p className="text-xs text-gray-400">{item.campaign}</p>}
                </div>
                <div className="text-right shrink-0">
                  <Stars rating={item.rating} />
                  <p className="text-xs text-gray-300 mt-1">{timeAgo(item.created_at)}</p>
                </div>
              </div>
              {item.comment && (
                <p className="text-sm text-gray-600 leading-relaxed">&ldquo;{item.comment}&rdquo;</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
