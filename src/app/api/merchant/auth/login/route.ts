import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { queryOne } from '@/lib/db';
import {
  comparePassword,
  signMerchantToken,
  merchantCookieOpts,
  type MerchantPayload,
} from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email?.trim() || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const merchant = await queryOne<{
      id:             string;
      email:          string;
      password_hash:  string;
      status:         string;
      email_verified: boolean;
      slug:           string;
      business_name:  string | null;
      plan_tier:      string;
      setup_complete: boolean;
    }>(
      `SELECT m.id, m.email, m.password_hash, m.status, m.email_verified,
              p.slug, p.business_name, p.plan_tier, p.setup_complete
       FROM merchants m
       JOIN merchant_profiles p ON p.merchant_id = m.id
       WHERE m.email = ?`,
      [email.trim().toLowerCase()],
    );

    if (!merchant) {
      return NextResponse.json({ error: 'No account found with that email.' }, { status: 401 });
    }
    if (merchant.status === 'suspended') {
      return NextResponse.json({ error: 'Your account has been suspended. Contact support.' }, { status: 403 });
    }
    if (!merchant.email_verified) {
      return NextResponse.json(
        { error: 'Please verify your email first. Check your inbox for the verification link.', code: 'EMAIL_UNVERIFIED' },
        { status: 403 },
      );
    }

    const valid = await comparePassword(password, merchant.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
    }

    // Activate pending accounts after first successful login
    if (merchant.status === 'pending') {
      const { execute } = await import('@/lib/db');
      await execute("UPDATE merchants SET status = 'active' WHERE id = ?", [merchant.id]);
    }

    const payload: MerchantPayload = {
      sub:          merchant.id,
      type:         'merchant',
      slug:         merchant.slug,
      businessName: merchant.business_name || '',
      plan:         merchant.plan_tier,
    };
    const token = signMerchantToken(payload);

    const store = await cookies();
    store.set(merchantCookieOpts.name, token, merchantCookieOpts);

    return NextResponse.json({
      ok:            true,
      slug:          merchant.slug,
      setupComplete: merchant.setup_complete,
    });
  } catch (err) {
    console.error('Merchant login error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
