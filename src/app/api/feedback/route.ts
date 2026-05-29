import { NextResponse } from 'next/server';
import { getCustomerFromRequest } from '@/lib/auth';
import { queryOne, execute } from '@/lib/db';

// ─── POST /api/feedback ───────────────────────────────────────────────────────
// body: { merchant_slug, campaign_id?, rating (1-5), comment? }
export async function POST(req: Request) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ error: 'Please log in to leave feedback.' }, { status: 401 });
    }

    const { merchant_slug, campaign_id, rating, comment } = await req.json();

    if (!merchant_slug || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Invalid feedback data.' }, { status: 400 });
    }

    const merchant = await queryOne<{ id: string }>(
      `SELECT m.id FROM merchants m
       JOIN merchant_profiles mp ON mp.merchant_id = m.id
       WHERE mp.slug = ?`,
      [merchant_slug],
    );
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found.' }, { status: 404 });
    }

    await execute(
      `INSERT INTO feedback (id, customer_id, merchant_id, campaign_id, rating, comment)
       VALUES (UUID(), ?, ?, ?, ?, ?)`,
      [customer.id, merchant.id, campaign_id || null, Math.round(rating), comment?.trim() || null],
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Feedback POST error:', err);
    return NextResponse.json({ error: 'Failed to save feedback.' }, { status: 500 });
  }
}
