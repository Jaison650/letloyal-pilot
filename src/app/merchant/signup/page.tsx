'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, Building2, AlertCircle, CheckCircle } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';

export default function MerchantSignupPage() {
  const router = useRouter();

  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [businessName, setBusinessName] = useState('');
  const [showPw,       setShowPw]       = useState(false);
  const [error,        setError]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [done,         setDone]         = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/merchant/auth/signup', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim(), password, business_name: businessName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setDone(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="card max-w-md w-full text-center space-y-5">
          <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto">
            <CheckCircle size={32} className="text-teal-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Check your email</h2>
          <p className="text-gray-500">
            We sent a verification link to <strong className="text-gray-700">{email}</strong>.
            Click it to activate your merchant account.
          </p>
          <div className="bg-teal-50 rounded-xl p-4 text-sm text-teal-700">
            Didn&apos;t receive it?{' '}
            <button
              onClick={async () => {
                await fetch('/api/merchant/auth/resend-verification', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email }),
                });
                alert('Verification email resent!');
              }}
              className="font-semibold underline"
            >
              Resend email
            </button>
          </div>
          <Link href="/merchant/login" className="text-sm text-teal-600 hover:underline">
            Back to sign in →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/"><Logo size={32} /></Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-6">Create Merchant Account</h1>
          <p className="text-gray-500 mt-2">Start rewarding your customers today — free</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Business Name</label>
            <div className="relative">
              <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="e.g. BrewHouse Café"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="input pl-11"
                autoComplete="organization"
                autoFocus
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Business Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                placeholder="owner@mybusiness.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input pl-11"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showPw ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input pl-11 pr-11"
                autoComplete="new-password"
                required
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" /> {error}
            </div>
          )}

          <Button type="submit" loading={loading} fullWidth size="lg">Create Account →</Button>

          <p className="text-xs text-gray-400 text-center">
            By signing up you agree to our{' '}
            <Link href="/terms" className="underline hover:text-teal-600">Terms</Link> and{' '}
            <Link href="/privacy" className="underline hover:text-teal-600">Privacy Policy</Link>.
          </p>
        </form>

        <p className="text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link href="/merchant/login" className="text-teal-600 font-semibold hover:underline">Sign in →</Link>
        </p>
      </div>
    </div>
  );
}
