import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { queryOne, execute } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { sendMerchantVerificationEmail, sendAdminNewMerchantAlert } from '@/lib/email';
import { slugify } from '@/lib/utils';
import { isValidEmail } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const { email, password, business_name } = await req.json();

    // ── Validation ─────────────────────────────────────────────────────────────
    if (!email?.trim() || !isValidEmail(email.trim())) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!password || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }
    if (!business_name?.trim()) {
      return NextResponse.json({ error: 'Business name is required.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName  = business_name.trim();

    // ── Check duplicate email ──────────────────────────────────────────────────
    const existing = await queryOne('SELECT id FROM merchants WHERE email = ?', [cleanEmail]);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    // ── Generate unique slug ───────────────────────────────────────────────────
    let slug    = slugify(cleanName);
    let attempt = 0;
    while (true) {
      const taken = await queryOne('SELECT id FROM merchant_profiles WHERE slug = ?', [slug]);
      if (!taken) break;
      attempt++;
      slug = `${slugify(cleanName)}-${attempt}`;
    }

    // ── Create merchant + profile ──────────────────────────────────────────────
    const merchantId   = crypto.randomUUID();
    const profileId    = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    await execute(
      `INSERT INTO merchants (id, email, password_hash, status, email_verified)
       VALUES (?, ?, ?, 'pending', FALSE)`,
      [merchantId, cleanEmail, passwordHash],
    );

    await execute(
      `INSERT INTO merchant_profiles (id, merchant_id, slug, business_name, setup_complete, plan_tier)
       VALUES (?, ?, ?, ?, FALSE, 'starter')`,
      [profileId, merchantId, slug, cleanName],
    );

    // ── Create email verification token ───────────────────────────────────────
    const rawToken  = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await execute(
      `INSERT INTO email_verifications (merchant_id, token_hash, expires_at)
       VALUES (?, ?, ?)`,
      [merchantId, tokenHash, expiresAt],
    );

    // ── Send emails (non-blocking) ─────────────────────────────────────────────
    sendMerchantVerificationEmail({ to: cleanEmail, name: cleanName, token: rawToken }).catch(() => {});
    sendAdminNewMerchantAlert({ merchantEmail: cleanEmail, merchantName: cleanName }).catch(() => {});

    return NextResponse.json({ ok: true, email: cleanEmail });
  } catch (err) {
    console.error('Merchant signup error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
