import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query } from '@/lib/db';

// ─── GET /api/merchants/[slug]/reports/customers ──────────────────────────────
// Returns customer enrollment data as JSON (UI converts to CSV/Excel)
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

    const rows = await query<{
      customer_name:  string;
      contact:        string;
      campaign:       string;
      campaign_type:  string;
      stamp_count:    number;
      points_balance: number;
      cycle_number:   number;
      status:         string;
      enrolled_at:    string;
      updated_at:     string;
    }>(
      `SELECT
         CONCAT(COALESCE(cu.first_name, ''), ' ', COALESCE(cu.last_name, '')) AS customer_name,
         COALESCE(cu.email, cu.phone_number, '')                               AS contact,
         cam.name                                                               AS campaign,
         cam.campaign_type,
         ce.stamp_count,
         ce.points_balance,
         ce.cycle_number,
         ce.status,
         ce.enrolled_at,
         ce.updated_at
       FROM customer_enrollments ce
       JOIN customers cu   ON cu.id  = ce.customer_id
       JOIN campaigns cam  ON cam.id = ce.campaign_id
       WHERE cam.merchant_id = ?
       ORDER BY ce.enrolled_at DESC`,
      [merchant.id],
    );

    return NextResponse.json({ ok: true, rows, generated_at: new Date().toISOString() });
  } catch (err) {
    console.error('Reports/customers error:', err);
    return NextResponse.json({ error: 'Failed to generate report.' }, { status: 500 });
  }
}
