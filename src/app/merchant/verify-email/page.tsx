// This page is not directly used — email verification goes via GET /api/merchant/auth/verify-email
// which redirects to /merchant/login?verified=1
// This page handles any direct navigation to /merchant/verify-email

import Link from 'next/link';
import Logo from '@/components/ui/Logo';

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="card max-w-md w-full text-center space-y-4">
        <Logo size={32} className="justify-center" />
        <h1 className="text-2xl font-bold text-gray-900">Verify Your Email</h1>
        <p className="text-gray-500 text-sm">
          Check your inbox for the verification link we sent when you signed up.
          Click the link to activate your merchant account.
        </p>
        <Link href="/merchant/login" className="btn-primary btn-md w-full flex items-center justify-center">
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}
