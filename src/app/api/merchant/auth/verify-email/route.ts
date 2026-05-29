import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const url   = new URL(req.url);
    const token = url.searchParams.get('token');

    if (!token) {
      return NextResponse.redirect(new URL('/merchant/login?error=invalid_token', req.url));
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const record = await queryOne<{
      id:          string;
      merchant_id: string;
      expires_at:  Date;
      used_at:     Date | null;
    }>(
      'SELECT id, merchant_id, expires_at, used_at FROM email_verifications WHERE token_hash = ?',
      [tokenHash],
    );

    if (!record || record.used_at) {
      return NextResponse.redirect(new URL('/merchant/login?error=invalid_token', req.url));
    }
    if (new Date() > new Date(record.expires_at)) {
      return NextResponse.redirect(new URL('/merchant/login?error=token_expired', req.url));
    }

    // Mark verified
    await execute('UPDATE merchants SET email_verified = TRUE, status = ? WHERE id = ?', ['active', record.merchant_id]);
    await execute('UPDATE email_verifications SET used_at = NOW() WHERE id = ?', [record.id]);

    return NextResponse.redirect(new URL('/merchant/login?verified=1', req.url));
  } catch (err) {
    console.error('Email verification error:', err);
    return NextResponse.redirect(new URL('/merchant/login?error=server_error', req.url));
  }
}
