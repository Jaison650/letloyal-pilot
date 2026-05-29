'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Mail, AlertCircle, CheckCircle } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState('');
  const [error,   setError]   = useState('');
  const [sent,    setSent]    = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/auth/forgot-password', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setSent(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/"><Logo size={32} /></Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-6">Reset Password</h1>
          <p className="text-gray-500 mt-2">Enter your email and we&apos;ll send a reset link</p>
        </div>

        {sent ? (
          <div className="card text-center space-y-4">
            <div className="flex justify-center">
              <CheckCircle size={48} className="text-teal-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Check your inbox</h2>
            <p className="text-gray-500 text-sm">
              If an account exists for <strong>{email}</strong>, you&apos;ll receive a reset link within a few minutes.
            </p>
            <Link href="/auth/login" className="btn-primary btn-md w-full flex items-center justify-center">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input pl-11"
                  autoComplete="email"
                  autoFocus
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" /> {error}
              </div>
            )}

            <Button type="submit" loading={loading} fullWidth size="lg">Send Reset Link →</Button>
          </form>
        )}

        <p className="text-center text-sm text-gray-500">
          <Link href="/auth/login" className="text-teal-600 hover:underline">← Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
