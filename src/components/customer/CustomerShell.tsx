'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutGrid, CreditCard, User, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

const NAV = [
  { label: 'Home',    href: '/dashboard',  icon: LayoutGrid },
  { label: 'Cards',   href: '/cards',      icon: CreditCard },
  { label: 'Account', href: '/account',    icon: User       },
];

interface CustomerShellProps {
  firstName: string;
  children:  React.ReactNode;
}

export default function CustomerShell({ firstName, children }: CustomerShellProps) {
  const pathname = usePathname();
  const router   = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/auth/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-teal-600 rounded-lg flex items-center justify-center">
              <span className="text-white text-xs font-black">L</span>
            </div>
            <span className="font-bold text-gray-900 text-sm hidden sm:block">LetLoyal</span>
          </Link>

          <p className="text-sm text-gray-500 hidden sm:block">
            Hey, <span className="font-semibold text-gray-900">{firstName}</span> 👋
          </p>

          <button
            onClick={() => setMenuOpen(true)}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Side menu overlay */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="relative bg-white w-64 h-full shadow-2xl flex flex-col animate-slide-up">
            <div className="flex items-center justify-between px-5 py-5 border-b border-gray-100">
              <div>
                <p className="font-bold text-gray-900">Hey, {firstName}!</p>
                <p className="text-xs text-gray-400 mt-0.5">Your loyalty wallet</p>
              </div>
              <button onClick={() => setMenuOpen(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV.map(({ label, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    pathname === href
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              ))}
            </nav>

            <div className="px-3 py-4 border-t border-gray-100">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors"
              >
                <LogOut size={17} /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        {children}
      </main>

      {/* Bottom nav */}
      <nav className="bg-white border-t border-gray-200 sticky bottom-0 z-20">
        <div className="max-w-2xl mx-auto px-4 flex">
          {NAV.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors ${
                  active ? 'text-teal-600' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Icon size={20} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
