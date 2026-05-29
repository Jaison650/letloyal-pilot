import { NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/auth';
import { queryOne } from '@/lib/db';

// ─── GET /api/admin/stats ─────────────────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const admin = await getAdminFromRequest(req);
    if (!admin) return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });

    const stats = await queryOne<{
      total_merchants:   string;
      active_merchants:  string;
      total_customers:   string;
      total_campaigns:   string;
      active_campaigns:  string;
      scans_today:       string;
      scans_this_week:   string;
      redemptions_total: string;
      new_merchants_30d: string;
      new_customers_30d: string;
    }>(
      `SELECT
         (SELECT COUNT(*) FROM merchants)                        AS total_merchants,
         (SELECT COUNT(*) FROM merchants WHERE status = 'active') AS active_merchants,
         (SELECT COUNT(*) FROM customers)                        AS total_customers,
         (SELECT COUNT(*) FROM campaigns)                        AS total_campaigns,
         (SELECT COUNT(*) FROM campaigns WHERE status = 'active') AS active_campaigns,
         (SELECT COUNT(*) FROM visits WHERE DATE(created_at) = CURDATE()) AS scans_today,
         (SELECT COUNT(*) FROM visits WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS scans_this_week,
         (SELECT COALESCE(SUM(redemptions_count), 0) FROM campaigns) AS redemptions_total,
         (SELECT COUNT(*) FROM merchants WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS new_merchants_30d,
         (SELECT COUNT(*) FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS new_customers_30d`,
      [],
    );

    return NextResponse.json({
      ok: true,
      stats: {
        total_merchants:   parseInt(stats?.total_merchants   ?? '0'),
        active_merchants:  parseInt(stats?.active_merchants  ?? '0'),
        total_customers:   parseInt(stats?.total_customers   ?? '0'),
        total_campaigns:   parseInt(stats?.total_campaigns   ?? '0'),
        active_campaigns:  parseInt(stats?.active_campaigns  ?? '0'),
        scans_today:       parseInt(stats?.scans_today       ?? '0'),
        scans_this_week:   parseInt(stats?.scans_this_week   ?? '0'),
        redemptions_total: parseInt(stats?.redemptions_total ?? '0'),
        new_merchants_30d: parseInt(stats?.new_merchants_30d ?? '0'),
        new_customers_30d: parseInt(stats?.new_customers_30d ?? '0'),
      },
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return NextResponse.json({ error: 'Failed to load stats.' }, { status: 500 });
  }
}
