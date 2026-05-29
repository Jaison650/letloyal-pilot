'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Target, Users, CheckCircle2, BarChart3,
  LogOut, Menu, X, Zap, Bell, ChevronRight,
  MoreHorizontal, Maximize2, Settings, TrendingUp, Star,
} from 'lucide-react';
import { clsx } from 'clsx';
import QRKioskOverlay from '@/components/merchant/QRKioskOverlay';
import { PoweredBy } from '@/components/ui/Logo';

interface NavItem {
  label: string;
  icon:  React.ReactNode;
  href:  string;
  pulse?: boolean;
}

interface DashboardShellProps {
  slug:            string;
  merchantName:    string;
  planTier:        string;
  logoUrl:         string | null;
  brandColor:      string;
  children:        React.ReactNode;
  qrDataUrl?:      string;
  campaignId?:     string;
  rewardDescription?: string;
  rewardThreshold?: number;
  campaignType?:   'stamp' | 'points';
}

export default function DashboardShell({
  slug, merchantName, planTier, logoUrl, brandColor, children,
  qrDataUrl, campaignId, rewardDescription = '', rewardThreshold = 0,
  campaignType = 'stamp',
}: DashboardShellProps) {
  const pathname  = usePathname();
  const router    = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen,   setMoreOpen]   = useState(false);
  const [kioskOpen,  setKioskOpen]  = useState(false);
  const [clock,      setClock]      = useState('');
  const [greeting,   setGreeting]   = useState('');
  const [dateStr,    setDateStr]    = useState('');

  useEffect(() => {
    function tick() {
      const now = new Date();
      const h   = now.getHours();
      setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
      setClock(now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const primaryNav: NavItem[] = [
    { label: 'Dashboard',  icon: <LayoutDashboard size={18} />, href: `/merchant/${slug}` },
    { label: 'Campaigns',  icon: <Target          size={18} />, href: `/merchant/${slug}/campaigns` },
    { label: 'Customers',  icon: <Users           size={18} />, href: `/merchant/${slug}/customers` },
    { label: 'Validate',   icon: <CheckCircle2    size={18} />, href: `/merchant/${slug}/validate`, pulse: true },
    { label: 'Analytics',  icon: <BarChart3       size={18} />, href: `/merchant/${slug}/analytics` },
    { label: 'Reports',    icon: <TrendingUp      size={18} />, href: `/merchant/${slug}/reports` },
    { label: 'Feedback',   icon: <Star            size={18} />, href: `/merchant/${slug}/feedback` },
    { label: 'Notify',     icon: <Bell            size={18} />, href: `/merchant/${slug}/notifications` },
    { label: 'Settings',   icon: <Settings        size={18} />, href: `/merchant/${slug}/settings` },
  ];

  const isActive = (href: string) => {
    if (href === `/merchant/${slug}`) return pathname === href;
    return pathname.startsWith(href);
  };

  async function handleLogout() {
    await fetch('/api/merchant/auth/logout', { method: 'POST' });
    router.push('/merchant/login');
  }

  // ── Logo display ──────────────────────────────────────────────────────────────
  const LogoDisplay = ({ size }: { size: number }) => (
    logoUrl ? (
      <img src={logoUrl} alt={merchantName} className="w-full h-full object-cover" />
    ) : (
      <span className="text-white font-bold text-lg">
        {merchantName.charAt(0)}
      </span>
    )
  );

  const SidebarLinks = () => (
    <>
      {primaryNav.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer group',
              active
                ? 'bg-white/15 text-white font-semibold'
                : 'text-white/60 hover:text-white hover:bg-white/10',
            )}
          >
            <span className={clsx('shrink-0 transition-transform duration-150 group-hover:scale-110',
              active ? 'text-white' : 'text-white/60')}>
              {item.icon}
            </span>
            <span className="flex-1">{item.label}</span>
            {item.pulse && <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse shrink-0" />}
            {active && <ChevronRight size={14} className="text-white/40 shrink-0" />}
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Desktop Sidebar ──────────────────────────────────────────────────── */}
      <aside
        className="hidden lg:flex fixed left-0 top-0 h-full w-64 flex-col z-40"
        style={{ background: 'linear-gradient(135deg, #0F172A 0%, #134E4A 60%, #0D9488 100%)' }}
      >
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl overflow-hidden shrink-0 flex items-center justify-center"
              style={{ background: `${brandColor}40` }}
            >
              <LogoDisplay size={44} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-base text-white truncate leading-tight">{merchantName}</p>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold mt-0.5" style={{ color: '#5EEAD4' }}>
                <Zap size={9} /> {planTier.toUpperCase()} PLAN
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-0.5 overflow-y-auto">
          <SidebarLinks />
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-white/50 hover:text-red-300 hover:bg-red-500/10 transition-all duration-150 font-medium"
          >
            <LogOut size={18} className="shrink-0" />
            <span>Sign Out</span>
          </button>
          <div className="pt-1 pb-1 flex justify-center">
            <PoweredBy />
          </div>
        </div>
      </aside>

      {/* ── Mobile top bar ───────────────────────────────────────────────────── */}
      <div
        className="lg:hidden fixed top-0 left-0 right-0 z-40 px-3 h-14 flex items-center justify-between border-b border-white/10"
        style={{ background: 'linear-gradient(135deg, #134E4A, #0D9488)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
            style={{ background: `${brandColor}40` }}
          >
            <LogoDisplay size={32} />
          </div>
          <span className="font-bold text-white text-sm truncate max-w-[160px]">{merchantName}</span>
        </div>
        <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="p-2 text-white/80">
          <Menu size={22} />
        </button>
      </div>

      {/* ── Mobile Drawer ────────────────────────────────────────────────────── */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div
            className="absolute left-0 top-0 h-full w-72 flex flex-col shadow-2xl"
            style={{ background: 'linear-gradient(135deg, #0F172A 0%, #134E4A 60%, #0D9488 100%)' }}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl overflow-hidden shrink-0 flex items-center justify-center"
                  style={{ background: `${brandColor}40` }}
                >
                  <LogoDisplay size={40} />
                </div>
                <div>
                  <p className="font-bold text-sm text-white">{merchantName}</p>
                  <span className="text-[10px] font-bold" style={{ color: '#5EEAD4' }}>{planTier.toUpperCase()} PLAN</span>
                </div>
              </div>
              <button onClick={() => setMobileOpen(false)} className="text-white/70 hover:text-white">
                <X size={22} />
              </button>
            </div>
            <nav className="flex-1 p-3 flex flex-col gap-0.5 overflow-y-auto">
              <SidebarLinks />
            </nav>
            <div className="p-3 border-t border-white/10">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-white/50 hover:text-red-300 hover:bg-red-500/10 transition-all"
              >
                <LogOut size={18} /><span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <main className="flex-1 min-w-0 lg:ml-64 pt-14 lg:pt-0 min-h-screen overflow-x-hidden">
        {/* Desktop header bar */}
        <div className="hidden lg:flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 sticky top-0 z-20">
          <div>
            <h2 className="font-bold text-xl text-gray-900">
              {greeting ? `${greeting}, ${merchantName}!` : `Welcome, ${merchantName}!`}
            </h2>
            <p className="text-sm text-gray-600 mt-0.5">{dateStr}</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="font-bold text-2xl text-teal-600 tabular-nums tracking-tight">{clock}</p>
            <Link
              href={`/merchant/${slug}/validate`}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
              style={{ background: 'linear-gradient(135deg, #0D9488, #5EEAD4)' }}
            >
              <CheckCircle2 size={15} /> Validate
            </Link>
          </div>
        </div>

        <div className="p-3 xs:p-4 lg:p-8 max-w-7xl mx-auto pb-28 lg:pb-8">
          {children}
        </div>
      </main>

      {/* ── QR Kiosk Overlay ─────────────────────────────────────────────────── */}
      {campaignId && (
        <QRKioskOverlay
          isOpen={kioskOpen}
          onClose={() => setKioskOpen(false)}
          qrDataUrl={qrDataUrl ?? ''}
          merchantName={merchantName}
          merchantSlug={slug}
          campaignId={campaignId}
          logoUrl={logoUrl}
          brandColor={brandColor}
          rewardDescription={rewardDescription}
          campaignType={campaignType}
          rewardThreshold={rewardThreshold}
        />
      )}

      {/* ── Mobile Bottom Nav ────────────────────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 safe-bottom">
        <div className="flex items-end justify-around px-1 pt-1" style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>

          <Link href={`/merchant/${slug}`}
            className={clsx('flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-xl transition-colors relative',
              isActive(`/merchant/${slug}`) ? 'text-teal-600' : 'text-gray-400')}>
            {isActive(`/merchant/${slug}`) && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-teal-600 rounded-full" />
            )}
            <LayoutDashboard size={20} />
            <span className="text-[9px] font-semibold">Home</span>
          </Link>

          <Link href={`/merchant/${slug}/validate`}
            className={clsx('flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-xl transition-colors relative',
              isActive(`/merchant/${slug}/validate`) ? 'text-teal-600' : 'text-gray-400')}>
            {isActive(`/merchant/${slug}/validate`) && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-teal-600 rounded-full" />
            )}
            <div className="relative">
              <CheckCircle2 size={20} />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-teal-400 rounded-full animate-pulse" />
            </div>
            <span className="text-[9px] font-semibold">Validate</span>
          </Link>

          {/* QR center button */}
          <div className="flex flex-col items-center flex-1 -mt-5">
            <button
              onClick={() => setKioskOpen(true)}
              className="w-14 h-14 rounded-2xl shadow-lg flex flex-col items-center justify-center gap-0.5 text-white transition-all active:scale-95 hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #134E4A, #0D9488)' }}
              aria-label="Show QR code"
            >
              <Maximize2 size={18} className="text-teal-400" />
              <span className="text-[8px] font-bold text-white/80">QR</span>
            </button>
            <span className="text-[9px] font-semibold text-teal-600 mt-1">QR Code</span>
          </div>

          <Link href={`/merchant/${slug}/customers`}
            className={clsx('flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-xl transition-colors relative',
              isActive(`/merchant/${slug}/customers`) ? 'text-teal-600' : 'text-gray-400')}>
            {isActive(`/merchant/${slug}/customers`) && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-teal-600 rounded-full" />
            )}
            <Users size={20} />
            <span className="text-[9px] font-semibold">Customers</span>
          </Link>

          <button
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center gap-0.5 flex-1 py-1.5 rounded-xl transition-colors text-gray-400 hover:text-teal-600"
          >
            <MoreHorizontal size={20} />
            <span className="text-[9px] font-semibold">More</span>
          </button>
        </div>
      </nav>

      {/* ── "More" bottom sheet ──────────────────────────────────────────────── */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMoreOpen(false)} />
          <div className="relative bg-white rounded-t-3xl px-4 pt-3 pb-8 space-y-1">
            <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-3" />
            {[
              { label: 'Campaigns', icon: <Target  size={18} />, href: `/merchant/${slug}/campaigns` },
              { label: 'Analytics', icon: <BarChart3 size={18} />, href: `/merchant/${slug}/analytics` },
              { label: 'Feedback',  icon: <Star    size={18} />, href: `/merchant/${slug}/feedback` },
              { label: 'Notify',    icon: <Bell    size={18} />, href: `/merchant/${slug}/notifications` },
              { label: 'Settings',  icon: <Settings size={18} />, href: `/merchant/${slug}/settings` },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={clsx(
                  'flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium text-sm transition-colors',
                  isActive(item.href) ? 'bg-teal-50 text-teal-600 font-semibold' : 'text-gray-900 hover:bg-gray-50',
                )}
              >
                <span className="text-gray-600">{item.icon}</span>
                {item.label}
                <ChevronRight size={16} className="ml-auto text-gray-400" />
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3.5 rounded-xl text-sm text-red-600 hover:bg-red-50 font-medium transition-colors"
            >
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
