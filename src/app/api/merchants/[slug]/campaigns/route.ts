import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { randomUUID } from 'crypto';

// ─── GET /api/merchants/[slug]/campaigns ──────────────────────────────────────
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const campaigns = await query(
      `SELECT id, name, description, campaign_type, status,
              reward_threshold, reward_value, start_date, end_date,
              daily_limit_per_customer, min_spend_per_transaction, points_per_euro,
              rules, participants_count, redemptions_count, created_at
       FROM campaigns
       WHERE merchant_id = ?
       ORDER BY created_at DESC`,
      [merchant.id],
    );

    return NextResponse.json({ ok: true, campaigns });
  } catch (err) {
    console.error('Campaigns GET error:', err);
    return NextResponse.json({ error: 'Failed to load campaigns.' }, { status: 500 });
  }
}

// ─── POST /api/merchants/[slug]/campaigns ─────────────────────────────────────
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      description,
      campaign_type,
      reward_threshold,
      reward_value,
      start_date,
      end_date,
      daily_limit_per_customer,
      min_spend_per_transaction,
      points_per_euro,
      terms,
    } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: 'Campaign name is required.' }, { status: 400 });
    }
    if (!campaign_type || !['stamp', 'points'].includes(campaign_type)) {
      return NextResponse.json({ error: 'Invalid campaign type.' }, { status: 400 });
    }
    if (!reward_threshold || reward_threshold < 1) {
      return NextResponse.json({ error: 'Reward threshold must be at least 1.' }, { status: 400 });
    }
    if (!reward_value?.trim()) {
      return NextResponse.json({ error: 'Reward description is required.' }, { status: 400 });
    }
    if (campaign_type === 'points' && (!points_per_euro || points_per_euro < 0.1)) {
      return NextResponse.json({ error: 'Points per euro must be at least 0.1.' }, { status: 400 });
    }

    const id    = randomUUID();
    const rules = terms ? JSON.stringify({ terms }) : null;

    await execute(
      `INSERT INTO campaigns
         (id, merchant_id, name, description, campaign_type,
          status, reward_threshold, reward_value,
          start_date, end_date,
          daily_limit_per_customer, min_spend_per_transaction, points_per_euro, rules)
       VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        merchant.id,
        name.trim(),
        description?.trim() || null,
        campaign_type,
        Number(reward_threshold),
        reward_value.trim(),
        start_date  || null,
        end_date    || null,
        daily_limit_per_customer    ? Number(daily_limit_per_customer)    : null,
        min_spend_per_transaction   ? Number(min_spend_per_transaction)   : null,
        points_per_euro             ? Number(points_per_euro)             : null,
        rules,
      ],
    );

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    console.error('Campaign create error:', err);
    return NextResponse.json({ error: 'Failed to create campaign.' }, { status: 500 });
  }
}
