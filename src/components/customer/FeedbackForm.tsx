'use client';
import { useState } from 'react';
import { Star, Loader2, CheckCircle2 } from 'lucide-react';

interface FeedbackFormProps {
  merchantSlug: string;
  campaignId?:  string;
  onDone?:      () => void;
}

export default function FeedbackForm({ merchantSlug, campaignId, onDone }: FeedbackFormProps) {
  const [rating,   setRating]   = useState(0);
  const [hover,    setHover]    = useState(0);
  const [comment,  setComment]  = useState('');
  const [saving,   setSaving]   = useState(false);
  const [done,     setDone]     = useState(false);
  const [error,    setError]    = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) { setError('Please select a star rating.'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/feedback', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ merchant_slug: merchantSlug, campaign_id: campaignId, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Failed.'); return; }
      setDone(true);
      setTimeout(() => onDone?.(), 1500);
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <div className="text-center py-6 space-y-2">
        <CheckCircle2 size={36} className="text-teal-600 mx-auto" />
        <p className="font-bold text-gray-900">Thank you for your feedback!</p>
        <p className="text-gray-400 text-sm">Your review helps us improve.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">How was your experience?</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map(star => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="transition-transform hover:scale-110"
            >
              <Star
                size={32}
                className={`transition-colors ${
                  star <= (hover || rating)
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-gray-200 fill-gray-200'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">Comment (optional)</label>
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder="Tell us what you thought…"
          className="input resize-none text-sm"
          rows={3}
          maxLength={500}
        />
      </div>

      {error && <p className="text-red-600 text-xs">{error}</p>}

      <button
        type="submit"
        disabled={saving || !rating}
        className="w-full btn-primary btn-md disabled:opacity-50"
      >
        {saving ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : 'Submit Feedback'}
      </button>
    </form>
  );
}
