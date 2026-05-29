'use client';
import { useState } from 'react';
import { Bell, Send, Loader2, CheckCircle2, Users } from 'lucide-react';

export default function NotificationsPanel({ merchantSlug }: { merchantSlug: string }) {
  const [subject,  setSubject]  = useState('');
  const [message,  setMessage]  = useState('');
  const [sending,  setSending]  = useState(false);
  const [sent,     setSent]     = useState(false);
  const [error,    setError]    = useState('');

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) { setError('Subject and message are required.'); return; }
    setSending(true);
    setError('');
    try {
      const res  = await fetch(`/api/merchants/${merchantSlug}/broadcasts`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Failed to send.'); return; }
      setSent(true);
      setSubject('');
      setMessage('');
      setTimeout(() => setSent(false), 5000);
    } catch {
      setError('Network error.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="font-bold text-2xl text-gray-900">Notifications</h1>
        <p className="text-gray-500 mt-1 text-sm">Send a broadcast message to all your enrolled customers.</p>
      </div>

      {/* Info card */}
      <div className="card bg-teal-50 border border-teal-100 flex items-start gap-3">
        <Users size={18} className="text-teal-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-teal-800 text-sm">Broadcast to all customers</p>
          <p className="text-teal-700 text-xs mt-0.5">
            Messages are sent to all customers enrolled in at least one of your campaigns.
            Use this to share special offers, updates, or reward surprises.
          </p>
        </div>
      </div>

      {/* Sent success */}
      {sent && (
        <div className="card bg-green-50 border border-green-200 flex items-center gap-3 py-4">
          <CheckCircle2 size={20} className="text-green-600" />
          <p className="font-semibold text-green-800 text-sm">Broadcast sent successfully!</p>
        </div>
      )}

      {/* Compose form */}
      <form onSubmit={handleSend} className="card space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Bell size={16} className="text-teal-600" />
          <h2 className="font-bold text-gray-900">Compose Message</h2>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-gray-700">Subject</label>
          <input
            type="text"
            value={subject}
            onChange={e => { setSubject(e.target.value); setError(''); }}
            placeholder="e.g. Special offer this weekend!"
            className="input"
            maxLength={200}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-gray-700">Message</label>
          <textarea
            value={message}
            onChange={e => { setMessage(e.target.value); setError(''); }}
            placeholder="e.g. Hi! As a loyal customer, enjoy 20% off your next visit this Saturday. Show this message at the counter."
            className="input resize-none"
            rows={5}
            maxLength={1000}
            required
          />
          <p className="text-xs text-gray-400 text-right">{message.length}/1000</p>
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={sending}
          className="w-full btn-primary btn-md disabled:opacity-60"
        >
          {sending ? (
            <><Loader2 size={16} className="animate-spin" /> Sending…</>
          ) : (
            <><Send size={16} /> Send Broadcast</>
          )}
        </button>
      </form>

      <p className="text-xs text-gray-400 text-center">
        Broadcasts are logged and customers can opt out of marketing communications in their account settings.
      </p>
    </div>
  );
}
