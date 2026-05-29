import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';

// ─── GET /api/merchants/[slug]/feedback ───────────────────────────────────────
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

    const [items, summary] = await Promise.all([
      query<{
        id:           string;
        rating:       number;
        comment:      string | null;
        campaign:     string | null;
        customer_name: string;
        created_at:   string;
      }>(
        `SELECT
           f.id, f.rating, f.comment, f.created_at,
           COALESCE(cu.first_name, 'Customer') AS customer_name,
           cam.name AS campaign
         FROM feedback f
         JOIN customers cu ON cu.id = f.customer_id
         LEFT JOIN campaigns cam ON cam.id = f.campaign_id
         WHERE f.merchant_id = ?
         ORDER BY f.created_at DESC
         LIMIT 50`,
        [merchant.id],
      ),
      queryOne<{ avg_rating: string; total: string }>(
        `SELECT AVG(rating) AS avg_rating, COUNT(*) AS total
         FROM feedback WHERE merchant_id = ?`,
        [merchant.id],
      ),
    ]);

    return NextResponse.json({
      ok: true,
      items,
      avg_rating: parseFloat(summary?.avg_rating ?? '0'),
      total:      parseInt(summary?.total ?? '0'),
    });
  } catch (err) {
    console.error('Feedback GET error:', err);
    return NextResponse.json({ error: 'Failed to load feedback.' }, { status: 500 });
  }
}
