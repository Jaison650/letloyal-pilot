import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug }   = await params;
    const merchant   = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const [todayScans, activeCustomers, pointsToday, weekRedemptions, recentTxns] =
      await Promise.all([
        queryOne<{ count: string }>(
          `SELECT COUNT(*) as count FROM visits
           WHERE merchant_id = ? AND DATE(created_at) = CURDATE()`,
          [merchant.id],
        ),
        queryOne<{ count: string }>(
          `SELECT COUNT(DISTINCT ce.customer_id) as count
           FROM customer_enrollments ce
           JOIN campaigns c ON c.id = ce.campaign_id
           WHERE c.merchant_id = ? AND ce.status = 'active'`,
          [merchant.id],
        ),
        queryOne<{ total: string }>(
          `SELECT COALESCE(SUM(points_earned), 0) as total FROM visits
           WHERE merchant_id = ? AND DATE(created_at) = CURDATE()`,
          [merchant.id],
        ),
        queryOne<{ count: string }>(
          `SELECT COUNT(*) as count FROM redemptions r
           JOIN campaigns c ON c.id = r.campaign_id
           WHERE c.merchant_id = ? AND r.status = 'validated'
             AND r.validated_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
          [merchant.id],
        ),
        query<{
          customer_name:  string;
          masked_contact: string;
          timestamp:      string;
          type:           string;
          points:         number;
          campaign:       string;
        }>(
          `SELECT
             COALESCE(cu.first_name, 'Customer') AS customer_name,
             CASE
               WHEN cu.phone_number IS NOT NULL
                 THEN CONCAT(LEFT(cu.phone_number, 4), ' *** **', RIGHT(cu.phone_number, 2))
               WHEN cu.email IS NOT NULL
                 THEN CONCAT(LEFT(cu.email, 3), '***@***')
               ELSE 'Customer'
             END AS masked_contact,
             v.created_at AS timestamp,
             v.visit_type AS type,
             v.points_earned AS points,
             cam.name AS campaign
           FROM visits v
           JOIN customers cu  ON cu.id  = v.customer_id
           JOIN campaigns cam ON cam.id = v.campaign_id
           WHERE v.merchant_id = ?
           ORDER BY v.created_at DESC LIMIT 15`,
          [merchant.id],
        ),
      ]);

    return NextResponse.json({
      today_scans:          parseInt(todayScans?.count   ?? '0'),
      active_customers:     parseInt(activeCustomers?.count ?? '0'),
      points_issued_today:  parseInt(pointsToday?.total  ?? '0'),
      redemptions_this_week: parseInt(weekRedemptions?.count ?? '0'),
      recent_transactions:  recentTxns,
    });
  } catch (err) {
    console.error('Dashboard API error:', err);
    return NextResponse.json({ error: 'Failed to load dashboard data.' }, { status: 500 });
  }
}
