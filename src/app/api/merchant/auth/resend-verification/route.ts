import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';
import { sendMerchantVerificationEmail } from '@/lib/email';
import { isValidEmail } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email?.trim() || !isValidEmail(email.trim())) {
      return NextResponse.json({ error: 'Valid email required.' }, { status: 400 });
    }

    const merchant = await queryOne<{ id: string; email: string; email_verified: boolean; business_name: string | null }>(
      `SELECT m.id, m.email, m.email_verified, p.business_name
       FROM merchants m JOIN merchant_profiles p ON p.merchant_id = m.id
       WHERE m.email = ?`,
      [email.trim().toLowerCase()],
    );

    if (!merchant || merchant.email_verified) return NextResponse.json({ ok: true });

    // Delete existing verification tokens
    await execute('DELETE FROM email_verifications WHERE merchant_id = ?', [merchant.id]);

    const rawToken  = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await execute(
      'INSERT INTO email_verifications (merchant_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [merchant.id, tokenHash, expiresAt],
    );

    sendMerchantVerificationEmail({
      to:    merchant.email,
      name:  merchant.business_name || 'there',
      token: rawToken,
    }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Resend verification error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
