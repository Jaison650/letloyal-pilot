'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle, Info } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';

function MerchantLoginForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const verified     = searchParams.get('verified') === '1';
  const errorParam   = searchParams.get('error');

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState(
    errorParam === 'invalid_token'  ? 'Invalid or expired verification link.' :
    errorParam === 'token_expired'  ? 'Verification link expired. Please request a new one.' :
    errorParam === 'server_error'   ? 'Something went wrong. Please try again.' : '',
  );
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setUnverifiedEmail('');
    try {
      const res  = await fetch('/api/merchant/auth/login', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'EMAIL_UNVERIFIED') {
          setUnverifiedEmail(email.trim());
        }
        setError(data.error);
        return;
      }
      if (data.setupComplete) {
        router.push(`/merchant/${data.slug}`);
      } else {
        router.push('/merchant/onboarding');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResending(true);
    await fetch('/api/merchant/auth/resend-verification', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: unverifiedEmail }),
    });
    setResending(false);
    setResent(true);
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px] space-y-6">

        <div className="text-center">
          <Link href="/"><Logo size={32} /></Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-6">Merchant Login</h1>
          <p className="text-gray-500 mt-1.5 text-sm">Access your loyalty dashboard</p>
        </div>

        {verified && (
          <div className="bg-green-50 border border-green-200 rounded-2xl px-4 py-3.5 flex items-center gap-3">
            <CheckCircle size={18} className="text-green-600 shrink-0" />
            <p className="text-sm text-green-700 font-medium">Email verified! You can now sign in.</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="card space-y-5">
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
                autoFocus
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
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input pl-11 pr-11"
                autoComplete="current-password"
                required
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="flex justify-end mt-1.5">
              <Link href="/merchant/forgot-password" className="text-xs text-teal-600 hover:underline">Forgot password?</Link>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 space-y-2">
              <div className="flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" /> {error}
              </div>
              {unverifiedEmail && !resent && (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-xs text-red-600 underline"
                >
                  {resending ? 'Sending…' : 'Resend verification email →'}
                </button>
              )}
              {resent && <p className="text-xs text-green-600 font-medium">Verification email resent!</p>}
            </div>
          )}

          <Button type="submit" loading={loading} fullWidth size="lg">Sign In to Dashboard →</Button>
        </form>

        <div className="card bg-blue-50 border-blue-200 flex gap-3 p-4">
          <Info size={17} className="text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700">
            <strong>New merchant?</strong>{' '}
            <Link href="/merchant/signup" className="underline font-semibold">Create a free account →</Link>
          </p>
        </div>

        <p className="text-center text-xs text-gray-400">
          <Link href="/" className="hover:text-teal-600">← Back to homepage</Link>
        </p>
      </div>
    </div>
  );
}

export default function MerchantLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-96 h-96 bg-gray-100 rounded-2xl animate-pulse" /></div>}>
      <MerchantLoginForm />
    </Suspense>
  );
}
