'use client';
import { useState } from 'react';
import { CreditCard, RefreshCw } from 'lucide-react';
import LoyaltyCard from '@/components/customer/LoyaltyCard';
import type { EnrolledCard } from '@/app/api/me/cards/route';

interface CardsListProps {
  initialCards: EnrolledCard[];
  firstName:    string;
}

export default function CardsList({ initialCards, firstName }: CardsListProps) {
  const [cards,     setCards]     = useState<EnrolledCard[]>(initialCards);
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const res  = await fetch('/api/me/cards');
      const data = await res.json();
      if (res.ok) setCards(data.cards);
    } catch { /* noop */ }
    finally { setRefreshing(false); }
  }

  function updateCard(updated: EnrolledCard) {
    setCards(prev => prev.map(c => c.enrollment_id === updated.enrollment_id ? updated : c));
  }

  const readyToRedeem = cards.filter(c => {
    const progress = c.campaign_type === 'stamp' ? c.stamp_count : c.points_balance;
    return progress >= c.reward_threshold;
  });
  const inProgress = cards.filter(c => {
    const progress = c.campaign_type === 'stamp' ? c.stamp_count : c.points_balance;
    return progress < c.reward_threshold;
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      {/* Hero greeting */}
      <div className="mb-6">
        <h1 className="font-bold text-2xl text-gray-900">{greeting}, {firstName}!</h1>
        <p className="text-gray-500 mt-1 text-sm">
          {cards.length === 0
            ? 'Scan a merchant QR to start earning rewards.'
            : `${cards.length} loyalty card${cards.length !== 1 ? 's' : ''} · ${readyToRedeem.length} ready to redeem`}
        </p>
      </div>

      {/* Refresh */}
      <div className="flex justify-end mb-4">
        <button
          onClick={refresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-teal-600 transition-colors"
        >
          <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center">
            <CreditCard size={28} className="text-teal-600 opacity-50" />
          </div>
          <div>
            <p className="font-bold text-lg text-gray-900">No loyalty cards yet</p>
            <p className="text-gray-500 text-sm mt-1 max-w-xs">
              Visit a participating merchant and scan their QR code to start collecting rewards.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {readyToRedeem.length > 0 && (
            <section>
              <h2 className="text-xs font-bold text-teal-600 uppercase tracking-wide mb-3">
                Ready to Redeem 🎉
              </h2>
              <div className="space-y-4">
                {readyToRedeem.map(c => (
                  <LoyaltyCard key={c.enrollment_id} card={c} onRedeem={updateCard} />
                ))}
              </div>
            </section>
          )}

          {inProgress.length > 0 && (
            <section>
              <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                In Progress
              </h2>
              <div className="space-y-4">
                {inProgress.map(c => (
                  <LoyaltyCard key={c.enrollment_id} card={c} onRedeem={updateCard} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
