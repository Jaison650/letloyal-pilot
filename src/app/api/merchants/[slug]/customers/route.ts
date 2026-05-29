import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query } from '@/lib/db';

export interface CustomerRow {
  customer_id:    string;
  first_name:     string | null;
  last_name:      string | null;
  email:          string | null;
  phone_number:   string | null;
  campaign_id:    string;
  campaign_name:  string;
  campaign_type:  'stamp' | 'points';
  stamp_count:    number;
  points_balance: number;
  reward_threshold: number;
  cycle_number:   number;
  enrolled_at:    string;
  updated_at:     string;
}

// ─── GET /api/merchants/[slug]/customers ──────────────────────────────────────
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

    const url    = new URL(req.url);
    const search = url.searchParams.get('q') ?? '';
    const limit  = Math.min(100, parseInt(url.searchParams.get('limit') ?? '50'));
    const offset = parseInt(url.searchParams.get('offset') ?? '0');

    const searchClause = search
      ? `AND (cu.first_name LIKE ? OR cu.last_name LIKE ? OR cu.email LIKE ? OR cu.phone_number LIKE ?)`
      : '';
    const searchParams = search ? Array(4).fill(`%${search}%`) : [];

    const customers = await query<CustomerRow>(
      `SELECT
         cu.id             AS customer_id,
         cu.first_name,
         cu.last_name,
         cu.email,
         cu.phone_number,
         cam.id            AS campaign_id,
         cam.name          AS campaign_name,
         cam.campaign_type,
         cam.reward_threshold,
         ce.stamp_count,
         ce.points_balance,
         ce.cycle_number,
         ce.enrolled_at,
         ce.updated_at
       FROM customer_enrollments ce
       JOIN customers cu  ON cu.id  = ce.customer_id
       JOIN campaigns cam ON cam.id = ce.campaign_id
       WHERE cam.merchant_id = ?
         ${searchClause}
       ORDER BY ce.updated_at DESC
       LIMIT ? OFFSET ?`,
      [merchant.id, ...searchParams, limit, offset],
    );

    return NextResponse.json({ ok: true, customers, total: customers.length });
  } catch (err) {
    console.error('Customers API error:', err);
    return NextResponse.json({ error: 'Failed to load customers.' }, { status: 500 });
  }
}
