import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { queryOne } from '@/lib/db';
import {
  comparePassword,
  signCustomerToken,
  customerCookieOpts,
  type CustomerPayload,
} from '@/lib/auth';
import { isValidEmail } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const { identifier, password } = await req.json();

    if (!identifier?.trim() || !password) {
      return NextResponse.json({ error: 'Phone/email and password are required.' }, { status: 400 });
    }

    const id = identifier.trim();
    const byEmail = isValidEmail(id);

    // ── Find customer by phone or email ───────────────────────────────────────
    const customer = await queryOne<{
      id:            string;
      phone_number:  string | null;
      email:         string | null;
      first_name:    string | null;
      password_hash: string;
      status:        string;
    }>(
      byEmail
        ? 'SELECT id, phone_number, email, first_name, password_hash, status FROM customers WHERE email = ?'
        : 'SELECT id, phone_number, email, first_name, password_hash, status FROM customers WHERE phone_number = ?',
      [byEmail ? id.toLowerCase() : id],
    );

    if (!customer) {
      return NextResponse.json(
        { error: byEmail ? 'No account found with that email.' : 'No account found with that phone number.' },
        { status: 401 },
      );
    }
    if (customer.status !== 'active') {
      return NextResponse.json({ error: 'Your account has been suspended.' }, { status: 403 });
    }

    const valid = await comparePassword(password, customer.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
    }

    // ── Issue JWT cookie ──────────────────────────────────────────────────────
    const payload: CustomerPayload = {
      sub:       customer.id,
      type:      'customer',
      firstName: customer.first_name || 'there',
      ...(customer.email       ? { email: customer.email }             : {}),
      ...(customer.phone_number ? { phone: customer.phone_number }     : {}),
    };
    const token = signCustomerToken(payload);

    const store = await cookies();
    store.set(customerCookieOpts.name, token, customerCookieOpts);

    return NextResponse.json({ ok: true, firstName: customer.first_name });
  } catch (err) {
    console.error('Customer login error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
