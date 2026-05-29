import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query } from '@/lib/db';

// ─── GET /api/merchants/[slug]/reports/visits ─────────────────────────────────
// Returns visit/scan records for the last 90 days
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
    const days   = Math.min(365, parseInt(url.searchParams.get('days') ?? '90'));

    const rows = await query<{
      date:          string;
      customer_name: string;
      contact:       string;
      campaign:      string;
      visit_type:    string;
      points_earned: number;
      amount_spent:  number | null;
    }>(
      `SELECT
         DATE_FORMAT(v.created_at, '%Y-%m-%d %H:%i') AS \`date\`,
         CONCAT(COALESCE(cu.first_name, ''), ' ', COALESCE(cu.last_name, '')) AS customer_name,
         COALESCE(cu.email, cu.phone_number, '')  AS contact,
         cam.name                                 AS campaign,
         v.visit_type,
         v.points_earned,
         v.amount_spent
       FROM visits v
       JOIN customers cu  ON cu.id  = v.customer_id
       JOIN campaigns cam ON cam.id = v.campaign_id
       WHERE v.merchant_id = ?
         AND v.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       ORDER BY v.created_at DESC`,
      [merchant.id, days],
    );

    return NextResponse.json({ ok: true, rows, days, generated_at: new Date().toISOString() });
  } catch (err) {
    console.error('Reports/visits error:', err);
    return NextResponse.json({ error: 'Failed to generate report.' }, { status: 500 });
  }
}
