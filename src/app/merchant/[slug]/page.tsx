import { notFound, redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug, getActiveCampaigns } from '@/lib/merchants';
import { query, queryOne } from '@/lib/db';
import { visitQRUrl, generateQRDataUrl } from '@/lib/qr';
import DashboardShell   from '@/components/merchant/DashboardShell';
import StatsBar         from '@/components/merchant/StatsBar';
import QRPanel          from '@/components/merchant/QRPanel';
import TransactionFeed  from '@/components/merchant/TransactionFeed';
import ValidatorFAB     from '@/components/merchant/ValidatorFAB';
import InsightsPanel    from '@/components/merchant/InsightsPanel';
import CampaignRulesCard from '@/components/merchant/CampaignRulesCard';
import ProgressBar      from '@/components/ui/ProgressBar';
import { Trophy, Gift } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function MerchantDashboard({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}`);

  const merchant = await getMerchantBySlug(slug);
  if (!merchant) notFound();

  // Redirect to onboarding if not set up
  if (!merchant.setup_complete) redirect('/merchant/onboarding');

  const campaigns      = await getActiveCampaigns(merchant.id);
  const primaryCampaign = campaigns[0] ?? null;

  const [todayScans, activeCustomers, pointsToday, weekRedemptions, recentTxns, nearReward] =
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
      query<{
        name:        string;
        progress_pct: number;
        current:     number;
        threshold:   number;
        status:      string;
      }>(
        `SELECT
           COALESCE(cu.first_name, 'Customer') AS name,
           ROUND(
             CASE cam.campaign_type
               WHEN 'stamp'  THEN (ce.stamp_count   / NULLIF(cam.reward_threshold, 0)) * 100
               ELSE               (ce.points_balance / NULLIF(cam.reward_threshold, 0)) * 100
             END
           ) AS progress_pct,
           CASE cam.campaign_type
             WHEN 'stamp' THEN ce.stamp_count
             ELSE              ce.points_balance
           END AS current,
           cam.reward_threshold AS threshold,
           ce.status
         FROM customer_enrollments ce
         JOIN customers cu  ON cu.id  = ce.customer_id
         JOIN campaigns cam ON cam.id = ce.campaign_id
         WHERE cam.merchant_id = ? AND ce.status = 'active'
         ORDER BY progress_pct DESC LIMIT 5`,
        [merchant.id],
      ),
    ]);

  // Generate stamp QR for the primary campaign
  let staticQrDataUrl = '';
  if (primaryCampaign) {
    const qrUrl     = visitQRUrl(slug, primaryCampaign.id);
    staticQrDataUrl = await generateQRDataUrl(qrUrl, 400);
  }

  const brandColor = merchant.brand_color_primary;

  return (
    <DashboardShell
      slug={slug}
      merchantName={merchant.business_name ?? 'My Store'}
      planTier={merchant.plan_tier}
      logoUrl={merchant.logo_url}
      brandColor={brandColor}
      qrDataUrl={staticQrDataUrl}
      campaignId={primaryCampaign?.id}
      rewardDescription={primaryCampaign?.reward_value ?? ''}
      rewardThreshold={primaryCampaign?.reward_threshold ?? 0}
      campaignType={primaryCampaign?.campaign_type}
    >
      {/* Stats bar */}
      <div className="mb-5 sm:mb-8">
        <StatsBar
          todayScans={parseInt(todayScans?.count   ?? '0')}
          activeCustomers={parseInt(activeCustomers?.count ?? '0')}
          pointsIssuedToday={parseInt(pointsToday?.total  ?? '0')}
          redemptionsThisWeek={parseInt(weekRedemptions?.count ?? '0')}
        />
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">

        {/* Left column */}
        <div className="lg:col-span-1 space-y-6">

          {primaryCampaign && (
            <QRPanel
              merchantSlug={slug}
              merchantName={merchant.business_name ?? 'My Store'}
              logoUrl={merchant.logo_url}
              campaignType={primaryCampaign.campaign_type}
              campaignId={primaryCampaign.id}
              rewardDescription={primaryCampaign.reward_value ?? ''}
              rewardThreshold={primaryCampaign.reward_threshold}
              brandColor={brandColor}
              staticQrDataUrl={staticQrDataUrl}
            />
          )}

          {!primaryCampaign && (
            <div className="card text-center py-10 space-y-4">
              <p className="text-4xl">🎯</p>
              <h3 className="font-bold text-lg text-gray-900">No active campaign</h3>
              <p className="text-sm text-gray-500">Create your first loyalty campaign to start rewarding customers.</p>
              <Link
                href={`/merchant/${slug}/campaigns`}
                className="inline-block btn-primary btn-md"
              >
                Create Campaign
              </Link>
            </div>
          )}

          <InsightsPanel merchantSlug={slug} />

          {/* Campaigns list */}
          {campaigns.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-4 gap-2 min-w-0">
                <h3 className="font-bold text-base sm:text-lg truncate">Active Campaigns</h3>
                <Link href={`/merchant/${slug}/campaigns`} className="shrink-0 text-xs text-teal-600 font-semibold hover:underline">
                  View all
                </Link>
              </div>
              <div className="space-y-3">
                {campaigns.map((c) => (
                  <CampaignRulesCard
                    key={c.id}
                    campaign={{
                      id:                 c.id,
                      name:               c.name,
                      campaign_type:      c.campaign_type,
                      participants_count: c.participants_count,
                      redemptions_count:  c.redemptions_count,
                      reward_value:       c.reward_value,
                      reward_threshold:   c.reward_threshold,
                    }}
                    merchantSlug={slug}
                    brandColor={brandColor}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-6">

          {/* Active campaign highlight */}
          {primaryCampaign && (
            <div
              className="rounded-2xl p-4 sm:p-5 text-white"
              style={{ background: `linear-gradient(135deg, #0F172A, ${brandColor})` }}
            >
              <p className="text-[10px] font-bold text-white/60 uppercase tracking-widest mb-1">Running Campaign</p>
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-base sm:text-lg leading-tight truncate">{primaryCampaign.name}</h3>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Gift size={13} className="text-white/70 shrink-0" />
                    <p className="text-xs sm:text-sm text-white/85 truncate">{primaryCampaign.reward_value}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-2">
                  <p className="text-xl font-bold">{primaryCampaign.participants_count}</p>
                  <p className="text-[9px] text-white/60 font-medium">members</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-white/70">
                <span>
                  {primaryCampaign.campaign_type === 'stamp'
                    ? `${primaryCampaign.reward_threshold} stamps to unlock`
                    : `${primaryCampaign.reward_threshold} points to unlock`}
                </span>
                <span>{primaryCampaign.redemptions_count} redeemed</span>
              </div>
            </div>
          )}

          <TransactionFeed
            merchantSlug={slug}
            initialTransactions={recentTxns as Parameters<typeof TransactionFeed>[0]['initialTransactions']}
          />

          {nearReward.length > 0 && (
            <div className="card">
              <div className="flex items-center gap-2 mb-4 min-w-0">
                <Trophy size={16} className="text-teal-400 shrink-0" />
                <h3 className="font-bold text-base sm:text-lg flex-1 min-w-0 truncate">Near Reward</h3>
                <Link
                  href={`/merchant/${slug}/customers?filter=near_reward`}
                  className="shrink-0 text-xs text-teal-600 font-semibold hover:underline"
                >
                  View All
                </Link>
              </div>
              <div className="space-y-3">
                {nearReward.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-teal-50 rounded-full flex items-center justify-center text-teal-600 font-bold text-sm shrink-0">
                      {c.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="font-semibold text-sm truncate">{c.name}</p>
                        <p
                          className="text-xs font-bold shrink-0"
                          style={{ color: c.progress_pct >= 100 ? '#5EEAD4' : brandColor }}
                        >
                          {c.progress_pct >= 100
                            ? '🎁 Ready!'
                            : `${Math.max(0, c.threshold - c.current)} left`}
                        </p>
                      </div>
                      <ProgressBar value={Math.min(100, c.progress_pct ?? 0)} height="sm" />
                      <p className="text-[10px] text-gray-400 mt-0.5">{c.current} / {c.threshold}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ValidatorFAB merchantSlug={slug} />
    </DashboardShell>
  );
}
