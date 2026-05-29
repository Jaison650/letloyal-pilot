import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token?.trim()) {
      return NextResponse.json({ error: 'Invalid or missing reset token.' }, { status: 400 });
    }
    if (!password || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const record = await queryOne<{
      id:         string;
      entity_id:  string;
      expires_at: Date;
      used_at:    Date | null;
    }>(
      `SELECT id, entity_id, expires_at, used_at
       FROM password_reset_tokens
       WHERE token_hash = ? AND entity_type = 'customer'`,
      [tokenHash],
    );

    if (!record)                          return NextResponse.json({ error: 'Invalid or expired reset link.' }, { status: 400 });
    if (record.used_at)                   return NextResponse.json({ error: 'This reset link has already been used.' }, { status: 400 });
    if (new Date() > new Date(record.expires_at)) return NextResponse.json({ error: 'This reset link has expired. Please request a new one.' }, { status: 400 });

    const newHash = await hashPassword(password);

    await execute('UPDATE customers SET password_hash = ? WHERE id = ?', [newHash, record.entity_id]);
    await execute('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [record.id]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Customer reset-password error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
