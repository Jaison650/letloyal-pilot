import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { queryOne } from '@/lib/db';
import {
  comparePassword,
  signAdminToken,
  adminCookieOpts,
  type AdminPayload,
} from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email?.trim() || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const admin = await queryOne<{
      id:            string;
      email:         string;
      name:          string;
      role:          'super' | 'support';
      password_hash: string;
      status:        string;
    }>(
      `SELECT id, email, name, role, password_hash, status
       FROM admin_users WHERE email = ?`,
      [email.trim().toLowerCase()],
    );

    if (!admin || admin.status !== 'active') {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    const valid = await comparePassword(password, admin.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    const payload: AdminPayload = {
      sub:  admin.id,
      type: 'admin',
      role: admin.role,
      name: admin.name,
    };
    const token = signAdminToken(payload);

    const store = await cookies();
    store.set(adminCookieOpts.name, token, adminCookieOpts);

    return NextResponse.json({ ok: true, name: admin.name, role: admin.role });
  } catch (err) {
    console.error('Admin login error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
