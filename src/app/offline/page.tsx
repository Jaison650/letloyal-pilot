import Link from 'next/link';
import { WifiOff } from 'lucide-react';
import Logo from '@/components/ui/Logo';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 text-center">
      <Logo size={32} className="justify-center mb-8" />
      <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mb-6">
        <WifiOff size={32} className="text-gray-400" />
      </div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">You&apos;re offline</h1>
      <p className="text-gray-500 mb-8 max-w-sm">
        Check your internet connection and try again. Your loyalty data is saved and will sync when you&apos;re back online.
      </p>
      <button
        onClick={() => window.location.reload()}
        className="btn-primary btn-lg"
      >
        Try Again
      </button>
      <Link href="/dashboard" className="mt-4 text-sm text-teal-600 hover:underline">
        Go to Dashboard
      </Link>
    </div>
  );
}
