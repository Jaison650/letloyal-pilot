import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { query, queryOne, execute } from '@/lib/db';
import {
  hashPassword,
  signCustomerToken,
  customerCookieOpts,
  type CustomerPayload,
} from '@/lib/auth';
import { sendCustomerWelcomeEmail } from '@/lib/email';
import { isValidEmail, isValidPhone } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phone_number, email, password, first_name, last_name, marketing_consent } = body;

    // ── Validation ────────────────────────────────────────────────────────────
    const identifier = phone_number?.trim() || email?.trim();
    if (!identifier) {
      return NextResponse.json({ error: 'Phone number or email is required.' }, { status: 400 });
    }
    if (!password || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const usePhone = !!phone_number?.trim();
    const useEmail = !!email?.trim();

    if (usePhone && !isValidPhone(phone_number.trim())) {
      return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 });
    }
    if (useEmail && !isValidEmail(email.trim())) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    // ── Check duplicate ────────────────────────────────────────────────────────
    if (usePhone) {
      const existing = await queryOne('SELECT id FROM customers WHERE phone_number = ?', [phone_number.trim()]);
      if (existing) return NextResponse.json({ error: 'An account with this phone number already exists.' }, { status: 409 });
    }
    if (useEmail) {
      const existing = await queryOne('SELECT id FROM customers WHERE email = ?', [email.trim().toLowerCase()]);
      if (existing) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    // ── Create customer ────────────────────────────────────────────────────────
    const id           = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    const firstName    = first_name?.trim() || '';
    const lastName     = last_name?.trim() || '';
    const consent      = !!marketing_consent;

    await execute(
      `INSERT INTO customers
         (id, phone_number, email, first_name, last_name, password_hash, status, marketing_consent)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`,
      [
        id,
        usePhone ? phone_number.trim() : null,
        useEmail ? email.trim().toLowerCase() : null,
        firstName,
        lastName,
        passwordHash,
        consent,
      ],
    );

    // ── Send welcome email (non-blocking) ─────────────────────────────────────
    if (useEmail && firstName) {
      sendCustomerWelcomeEmail({ to: email.trim().toLowerCase(), name: firstName }).catch(() => {});
    }

    // ── Issue JWT cookie ──────────────────────────────────────────────────────
    const payload: CustomerPayload = {
      sub:       id,
      type:      'customer',
      firstName: firstName || 'there',
      ...(useEmail ? { email: email.trim().toLowerCase() } : {}),
      ...(usePhone ? { phone: phone_number.trim() } : {}),
    };
    const token = signCustomerToken(payload);

    const store = await cookies();
    store.set(customerCookieOpts.name, token, customerCookieOpts);

    return NextResponse.json({ ok: true, customerId: id, firstName });
  } catch (err) {
    console.error('Customer signup error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
