import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';
import { sendMerchantPasswordResetEmail } from '@/lib/email';
import { isValidEmail } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email?.trim() || !isValidEmail(email.trim())) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const merchant = await queryOne<{ id: string; email: string; business_name: string | null }>(
      `SELECT m.id, m.email, p.business_name
       FROM merchants m
       JOIN merchant_profiles p ON p.merchant_id = m.id
       WHERE m.email = ? AND m.status != 'suspended'`,
      [email.trim().toLowerCase()],
    );

    // Always return 200 to prevent enumeration
    if (!merchant) return NextResponse.json({ ok: true });

    const rawToken  = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await execute(
      `DELETE FROM password_reset_tokens WHERE entity_id = ? AND entity_type = 'merchant'`,
      [merchant.id],
    );

    await execute(
      `INSERT INTO password_reset_tokens (entity_id, entity_type, token_hash, expires_at)
       VALUES (?, 'merchant', ?, ?)`,
      [merchant.id, tokenHash, expiresAt],
    );

    sendMerchantPasswordResetEmail({
      to:    merchant.email,
      name:  merchant.business_name || 'there',
      token: rawToken,
    }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Merchant forgot-password error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
