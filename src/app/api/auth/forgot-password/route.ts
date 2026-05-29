import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';
import { sendCustomerPasswordResetEmail } from '@/lib/email';
import { isValidEmail } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email?.trim() || !isValidEmail(email.trim())) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const customer = await queryOne<{ id: string; first_name: string | null; email: string }>(
      'SELECT id, first_name, email FROM customers WHERE email = ? AND status = ?',
      [email.trim().toLowerCase(), 'active'],
    );

    // Always return success to prevent email enumeration
    if (!customer) {
      return NextResponse.json({ ok: true });
    }

    // Generate secure token
    const rawToken  = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate existing tokens
    await execute(
      `DELETE FROM password_reset_tokens WHERE entity_id = ? AND entity_type = 'customer'`,
      [customer.id],
    );

    // Store new token
    await execute(
      `INSERT INTO password_reset_tokens (entity_id, entity_type, token_hash, expires_at)
       VALUES (?, 'customer', ?, ?)`,
      [customer.id, tokenHash, expiresAt],
    );

    // Send email (non-blocking)
    sendCustomerPasswordResetEmail({
      to:    customer.email,
      name:  customer.first_name || 'there',
      token: rawToken,
    }).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Customer forgot-password error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
