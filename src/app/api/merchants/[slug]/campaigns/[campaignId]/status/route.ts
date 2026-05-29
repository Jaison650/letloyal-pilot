import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { queryOne, execute } from '@/lib/db';

// ─── PATCH /api/merchants/[slug]/campaigns/[campaignId]/status ────────────────
// body: { status: 'active' | 'paused' | 'ended' }
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; campaignId: string }> },
) {
  try {
    const { slug, campaignId } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const { status } = await req.json();
    if (!['active', 'paused', 'ended'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
    }

    const existing = await queryOne<{ status: string }>(
      `SELECT status FROM campaigns WHERE id = ? AND merchant_id = ?`,
      [campaignId, merchant.id],
    );
    if (!existing) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
    if (existing.status === 'ended') {
      return NextResponse.json({ error: 'Ended campaigns cannot be changed.' }, { status: 409 });
    }

    await execute(
      `UPDATE campaigns SET status = ? WHERE id = ? AND merchant_id = ?`,
      [status, campaignId, merchant.id],
    );

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    console.error('Campaign status error:', err);
    return NextResponse.json({ error: 'Failed to update status.' }, { status: 500 });
  }
}
