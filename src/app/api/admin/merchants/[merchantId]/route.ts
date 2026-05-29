import { NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/auth';
import { execute, queryOne } from '@/lib/db';

type Ctx = { params: Promise<{ merchantId: string }> };

// ─── PATCH /api/admin/merchants/[merchantId] ──────────────────────────────────
// body: { status?: 'active' | 'suspended'; plan_tier?: string }
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { merchantId } = await params;
    const admin = await getAdminFromRequest(req);
    if (!admin) return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });

    const body      = await req.json();
    const { status, plan_tier } = body;

    const merchant = await queryOne<{ id: string }>(
      `SELECT id FROM merchants WHERE id = ?`,
      [merchantId],
    );
    if (!merchant) return NextResponse.json({ error: 'Merchant not found.' }, { status: 404 });

    if (status && ['active', 'suspended', 'pending'].includes(status)) {
      await execute(`UPDATE merchants SET status = ? WHERE id = ?`, [status, merchantId]);
    }

    if (plan_tier && ['starter', 'growth', 'pro'].includes(plan_tier)) {
      await execute(
        `UPDATE merchant_profiles SET plan_tier = ? WHERE merchant_id = ?`,
        [plan_tier, merchantId],
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Admin merchant PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update merchant.' }, { status: 500 });
  }
}
