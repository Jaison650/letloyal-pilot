import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';

export interface AnalyticsData {
  // Time-series: last 30 days of scans
  daily_scans: { date: string; scans: number; spend: number }[];
  // Campaign breakdown
  campaign_performance: {
    name: string;
    participants: number;
    redemptions: number;
    rate: number;
  }[];
  // Summary totals
  total_customers:     number;
  total_scans_30d:     number;
  total_redemptions:   number;
  avg_visits_per_customer: number;
  top_day:             string | null;
  top_campaign:        string | null;
}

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

    const [dailyScans, campaignPerf, summaryStats] = await Promise.all([

      // Last 30 days: scans + total spend per day
      query<{ date: string; scans: number; spend: number }>(
        `SELECT
           DATE_FORMAT(created_at, '%Y-%m-%d') AS \`date\`,
           COUNT(*)                             AS scans,
           COALESCE(SUM(amount_spent), 0)       AS spend
         FROM visits
         WHERE merchant_id = ?
           AND created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
         GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
         ORDER BY \`date\``,
        [merchant.id],
      ),

      // Campaign performance
      query<{ name: string; participants: number; redemptions: number }>(
        `SELECT name, participants_count AS participants, redemptions_count AS redemptions
         FROM campaigns
         WHERE merchant_id = ? AND status != 'draft'
         ORDER BY participants_count DESC`,
        [merchant.id],
      ),

      // Summary stats
      queryOne<{
        total_customers:   string;
        total_scans:       string;
        total_redemptions: string;
        avg_visits:        string;
        top_day:           string | null;
        top_campaign:      string | null;
      }>(
        `SELECT
           (SELECT COUNT(DISTINCT ce.customer_id)
            FROM customer_enrollments ce
            JOIN campaigns c ON c.id = ce.campaign_id
            WHERE c.merchant_id = ?)                            AS total_customers,
           (SELECT COUNT(*) FROM visits
            WHERE merchant_id = ?
              AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS total_scans,
           (SELECT COALESCE(SUM(redemptions_count), 0)
            FROM campaigns WHERE merchant_id = ?)               AS total_redemptions,
           (SELECT COALESCE(AVG(visit_count), 0)
            FROM (
              SELECT COUNT(*) AS visit_count
              FROM visits WHERE merchant_id = ?
              GROUP BY customer_id
            ) sub)                                              AS avg_visits,
           (SELECT DATE_FORMAT(created_at, '%Y-%m-%d')
            FROM visits WHERE merchant_id = ?
            GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
            ORDER BY COUNT(*) DESC LIMIT 1)                     AS top_day,
           (SELECT name FROM campaigns
            WHERE merchant_id = ? AND participants_count > 0
            ORDER BY participants_count DESC LIMIT 1)           AS top_campaign`,
        [merchant.id, merchant.id, merchant.id, merchant.id, merchant.id, merchant.id],
      ),
    ]);

    // Fill missing days in the last 30 days with 0
    const today   = new Date();
    const allDays: { date: string; scans: number; spend: number }[] = [];
    const scanMap = new Map(dailyScans.map(d => [d.date, d]));

    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      allDays.push(scanMap.get(key) ?? { date: key, scans: 0, spend: 0 });
    }

    const analytics: AnalyticsData = {
      daily_scans: allDays,
      campaign_performance: campaignPerf.map(c => ({
        ...c,
        rate: c.participants > 0 ? Math.round((c.redemptions / c.participants) * 100) : 0,
      })),
      total_customers:         parseInt(summaryStats?.total_customers   ?? '0'),
      total_scans_30d:         parseInt(summaryStats?.total_scans       ?? '0'),
      total_redemptions:       parseInt(summaryStats?.total_redemptions ?? '0'),
      avg_visits_per_customer: Math.round(parseFloat(summaryStats?.avg_visits ?? '0') * 10) / 10,
      top_day:                 summaryStats?.top_day    ?? null,
      top_campaign:            summaryStats?.top_campaign ?? null,
    };

    return NextResponse.json({ ok: true, analytics });
  } catch (err) {
    console.error('Analytics API error:', err);
    return NextResponse.json({ error: 'Failed to load analytics.' }, { status: 500 });
  }
}
