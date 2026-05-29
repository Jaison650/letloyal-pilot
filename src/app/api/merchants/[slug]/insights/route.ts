import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { queryOne } from '@/lib/db';

interface Insight {
  type:     string;
  icon:     string;
  title:    string;
  message:  string;
  priority: 'high' | 'medium' | 'low';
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

    const insights: Insight[] = [];

    const [nearReward, dormant, todayActivity, totalCustomers] = await Promise.all([
      queryOne<{ count: string }>(
        `SELECT COUNT(*) as count
         FROM customer_enrollments ce
         JOIN campaigns c ON c.id = ce.campaign_id
         WHERE c.merchant_id = ? AND ce.status = 'active'
           AND (
             (c.campaign_type = 'stamp'  AND ce.stamp_count  >= c.reward_threshold * 0.8)
             OR (c.campaign_type = 'points' AND ce.points_balance >= c.reward_threshold * 0.8)
           )`,
        [merchant.id],
      ),
      queryOne<{ count: string }>(
        `SELECT COUNT(DISTINCT ce.customer_id) as count
         FROM customer_enrollments ce
         JOIN campaigns c ON c.id = ce.campaign_id
         WHERE c.merchant_id = ? AND ce.status = 'active'
           AND ce.updated_at < DATE_SUB(NOW(), INTERVAL 14 DAY)`,
        [merchant.id],
      ),
      queryOne<{ count: string }>(
        `SELECT COUNT(*) as count FROM visits
         WHERE merchant_id = ? AND DATE(created_at) = CURDATE()`,
        [merchant.id],
      ),
      queryOne<{ count: string }>(
        `SELECT COUNT(DISTINCT ce.customer_id) as count
         FROM customer_enrollments ce
         JOIN campaigns c ON c.id = ce.campaign_id
         WHERE c.merchant_id = ?`,
        [merchant.id],
      ),
    ]);

    const nearCount    = parseInt(nearReward?.count    ?? '0');
    const dormantCount = parseInt(dormant?.count       ?? '0');
    const todayCount   = parseInt(todayActivity?.count ?? '0');
    const totalCount   = parseInt(totalCustomers?.count ?? '0');

    if (nearCount > 0) {
      insights.push({
        type:     'near_reward',
        icon:     '🏆',
        title:    `${nearCount} customer${nearCount > 1 ? 's' : ''} near reward`,
        message:  `${nearCount} loyal customer${nearCount > 1 ? 's are' : ' is'} 80%+ of the way to their reward. A great time to encourage one more visit!`,
        priority: 'high',
      });
    }

    if (dormantCount > 0) {
      insights.push({
        type:     'dormant_customers',
        icon:     '💤',
        title:    `${dormantCount} inactive customer${dormantCount > 1 ? 's' : ''}`,
        message:  `${dormantCount} customer${dormantCount > 1 ? 's haven\'t' : ' hasn\'t'} visited in 2+ weeks. Send them a broadcast to re-engage.`,
        priority: 'medium',
      });
    }

    if (todayCount === 0 && totalCount > 0) {
      insights.push({
        type:     'no_activity',
        icon:     '📉',
        title:    'No scans today yet',
        message:  'Show your QR code to customers at the point of sale to start earning loyalty points for today.',
        priority: 'low',
      });
    }

    if (totalCount === 0) {
      insights.push({
        type:     'getting_started',
        icon:     '🚀',
        title:    'Ready to grow your loyalty program?',
        message:  'Display your QR code and invite your first customer to scan — it only takes 60 seconds for them to join!',
        priority: 'low',
      });
    }

    return NextResponse.json({ insights });
  } catch (err) {
    console.error('Insights API error:', err);
    return NextResponse.json({ insights: [] });
  }
}
