import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { MERCHANT_COOKIE } from '@/lib/constants';

export async function POST() {
  const store = await cookies();
  store.delete(MERCHANT_COOKIE);
  return NextResponse.json({ ok: true });
}
