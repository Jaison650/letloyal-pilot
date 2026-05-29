'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Mail, Phone, Calendar, LogOut, Shield } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface CustomerData {
  first_name:        string | null;
  last_name:         string | null;
  email:             string | null;
  phone_number:      string | null;
  marketing_consent: boolean;
  created_at:        string;
}

interface AccountPanelProps {
  customer:   CustomerData;
  customerId: string;
}

export default function AccountPanel({ customer, customerId: _ }: AccountPanelProps) {
  const router    = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const fullName = [customer.first_name, customer.last_name].filter(Boolean).join(' ') || 'Customer';
  const initial  = fullName[0].toUpperCase();

  async function handleLogout() {
    setLoggingOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/auth/login');
  }

  return (
    <div className="space-y-6">
      {/* Profile header */}
      <div className="flex flex-col items-center text-center py-6">
        <div className="w-20 h-20 bg-teal-600 rounded-full flex items-center justify-center text-white text-3xl font-black mb-3">
          {initial}
        </div>
        <h1 className="font-bold text-2xl text-gray-900">{fullName}</h1>
        <p className="text-gray-400 text-sm mt-1">Member since {formatDate(customer.created_at)}</p>
      </div>

      {/* Info card */}
      <div className="card space-y-4">
        <h2 className="font-bold text-gray-900 text-sm">Account Details</h2>

        {customer.email && (
          <div className="flex items-center gap-3">
            <Mail size={16} className="text-gray-400 shrink-0" />
            <div>
              <p className="text-xs text-gray-400">Email</p>
              <p className="text-sm font-semibold text-gray-900">{customer.email}</p>
            </div>
          </div>
        )}

        {customer.phone_number && (
          <div className="flex items-center gap-3">
            <Phone size={16} className="text-gray-400 shrink-0" />
            <div>
              <p className="text-xs text-gray-400">Phone</p>
              <p className="text-sm font-semibold text-gray-900">{customer.phone_number}</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <Calendar size={16} className="text-gray-400 shrink-0" />
          <div>
            <p className="text-xs text-gray-400">Joined</p>
            <p className="text-sm font-semibold text-gray-900">{formatDate(customer.created_at)}</p>
          </div>
        </div>
      </div>

      {/* Privacy */}
      <div className="card">
        <div className="flex items-center gap-3 mb-3">
          <Shield size={16} className="text-teal-600" />
          <h2 className="font-bold text-gray-900 text-sm">Privacy</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Marketing emails</p>
            <p className="text-xs text-gray-400">Receive offers and updates from merchants</p>
          </div>
          <div className={`w-10 h-6 rounded-full transition-colors ${customer.marketing_consent ? 'bg-teal-600' : 'bg-gray-200'}`}>
            <div className={`w-4 h-4 rounded-full bg-white shadow m-1 transition-transform ${customer.marketing_consent ? 'translate-x-4' : ''}`} />
          </div>
        </div>
      </div>

      {/* Sign out */}
      <button
        onClick={handleLogout}
        disabled={loggingOut}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-red-100 text-red-500 font-semibold text-sm hover:bg-red-50 transition-colors disabled:opacity-60"
      >
        <LogOut size={16} />
        {loggingOut ? 'Signing out…' : 'Sign Out'}
      </button>

      <p className="text-center text-xs text-gray-300 pb-4">
        LetLoyal · Your loyalty, your rewards
      </p>
    </div>
  );
}
