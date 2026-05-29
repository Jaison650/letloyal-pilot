import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { queryOne, execute } from '@/lib/db';

type Ctx = { params: Promise<{ slug: string; campaignId: string }> };

// ─── GET /api/merchants/[slug]/campaigns/[campaignId] ─────────────────────────
export async function GET(req: Request, { params }: Ctx) {
  try {
    const { slug, campaignId } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const campaign = await queryOne(
      `SELECT id, name, description, campaign_type, status,
              reward_threshold, reward_value, start_date, end_date,
              daily_limit_per_customer, min_spend_per_transaction, points_per_euro,
              rules, participants_count, redemptions_count
       FROM campaigns WHERE id = ? AND merchant_id = ?`,
      [campaignId, merchant.id],
    );

    if (!campaign) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
    return NextResponse.json({ ok: true, campaign });
  } catch (err) {
    console.error('Campaign GET error:', err);
    return NextResponse.json({ error: 'Failed to load campaign.' }, { status: 500 });
  }
}

// ─── PUT /api/merchants/[slug]/campaigns/[campaignId] ─────────────────────────
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { slug, campaignId } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const existing = await queryOne<{ status: string }>(
      `SELECT status FROM campaigns WHERE id = ? AND merchant_id = ?`,
      [campaignId, merchant.id],
    );
    if (!existing) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });

    const body = await req.json();
    const {
      name, description, reward_threshold, reward_value,
      start_date, end_date, daily_limit_per_customer,
      min_spend_per_transaction, points_per_euro, terms,
    } = body;

    if (!name?.trim())        return NextResponse.json({ error: 'Name required.' }, { status: 400 });
    if (!reward_value?.trim()) return NextResponse.json({ error: 'Reward description required.' }, { status: 400 });

    const rules = terms ? JSON.stringify({ terms }) : null;

    await execute(
      `UPDATE campaigns
       SET name = ?, description = ?, reward_threshold = ?, reward_value = ?,
           start_date = ?, end_date = ?,
           daily_limit_per_customer = ?, min_spend_per_transaction = ?,
           points_per_euro = ?, rules = ?
       WHERE id = ? AND merchant_id = ?`,
      [
        name.trim(),
        description?.trim() || null,
        Number(reward_threshold),
        reward_value.trim(),
        start_date || null,
        end_date   || null,
        daily_limit_per_customer  ? Number(daily_limit_per_customer)  : null,
        min_spend_per_transaction ? Number(min_spend_per_transaction) : null,
        points_per_euro           ? Number(points_per_euro)           : null,
        rules,
        campaignId,
        merchant.id,
      ],
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Campaign PUT error:', err);
    return NextResponse.json({ error: 'Failed to update campaign.' }, { status: 500 });
  }
}

// ─── DELETE /api/merchants/[slug]/campaigns/[campaignId] ──────────────────────
export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const { slug, campaignId } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const existing = await queryOne<{ participants_count: number }>(
      `SELECT participants_count FROM campaigns WHERE id = ? AND merchant_id = ?`,
      [campaignId, merchant.id],
    );
    if (!existing) return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
    if (existing.participants_count > 0) {
      return NextResponse.json(
        { error: 'Cannot delete a campaign with enrolled customers. End it instead.' },
        { status: 409 },
      );
    }

    await execute(`DELETE FROM campaigns WHERE id = ? AND merchant_id = ?`, [campaignId, merchant.id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Campaign DELETE error:', err);
    return NextResponse.json({ error: 'Failed to delete campaign.' }, { status: 500 });
  }
}
