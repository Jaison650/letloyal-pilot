import { NextRequest, NextResponse } from 'next/server';
import { decodeToken, isCustomer, isMerchant, isAdmin } from '@/lib/auth-edge';
import { CUSTOMER_COOKIE, MERCHANT_COOKIE, ADMIN_COOKIE } from '@/lib/constants';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ── Customer protected routes ─────────────────────────────────────────────
  if (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/cards') ||
    pathname.startsWith('/account') ||
    pathname.startsWith('/scan')
  ) {
    const token   = req.cookies.get(CUSTOMER_COOKIE)?.value;
    const payload = token ? decodeToken(token) : null;
    if (!payload || !isCustomer(payload)) {
      const url = req.nextUrl.clone();
      url.pathname = '/auth/login';
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }
  }

  // ── Merchant protected routes ─────────────────────────────────────────────
  if (
    pathname.startsWith('/merchant/') &&
    !pathname.startsWith('/merchant/login') &&
    !pathname.startsWith('/merchant/signup') &&
    !pathname.startsWith('/merchant/verify-email') &&
    !pathname.startsWith('/merchant/forgot-password') &&
    !pathname.startsWith('/merchant/reset-password')
  ) {
    const token   = req.cookies.get(MERCHANT_COOKIE)?.value;
    const payload = token ? decodeToken(token) : null;

    if (!payload || !isMerchant(payload)) {
      const url = req.nextUrl.clone();
      url.pathname = '/merchant/login';
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }

    // Onboarding gate — merchant must complete setup first
    const slugFromPath = pathname.split('/')[2];
    if (
      slugFromPath &&
      slugFromPath !== 'onboarding' &&
      payload.slug !== slugFromPath
    ) {
      const url = req.nextUrl.clone();
      url.pathname = `/merchant/${payload.slug}`;
      return NextResponse.redirect(url);
    }
  }

  // ── Admin protected routes ────────────────────────────────────────────────
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const token   = req.cookies.get(ADMIN_COOKIE)?.value;
    const payload = token ? decodeToken(token) : null;
    if (!payload || !isAdmin(payload)) {
      const url = req.nextUrl.clone();
      url.pathname = '/admin/login';
      return NextResponse.redirect(url);
    }
  }

  // ── Redirect already-authenticated customers away from auth pages ─────────
  if (pathname === '/auth/login' || pathname === '/auth/signup') {
    const token   = req.cookies.get(CUSTOMER_COOKIE)?.value;
    const payload = token ? decodeToken(token) : null;
    if (payload && isCustomer(payload)) {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }
  }

  // ── Redirect already-authenticated merchants away from login ──────────────
  if (pathname === '/merchant/login' || pathname === '/merchant/signup') {
    const token   = req.cookies.get(MERCHANT_COOKIE)?.value;
    const payload = token ? decodeToken(token) : null;
    if (payload && isMerchant(payload)) {
      return NextResponse.redirect(new URL(`/merchant/${payload.slug}`, req.url));
    }
  }

  // ── GDPR: Add security headers ────────────────────────────────────────────
  const response = NextResponse.next();
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(self), microphone=(), geolocation=()',
  );

  return response;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/cards/:path*',
    '/account/:path*',
    '/scan/:path*',
    '/merchant/:path*',
    '/admin/:path*',
    '/auth/:path*',
  ],
};
