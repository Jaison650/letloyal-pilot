import { redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug, getAllCampaigns } from '@/lib/merchants';
import DashboardShell from '@/components/merchant/DashboardShell';
import CampaignsList  from '@/components/merchant/CampaignsList';

export const dynamic = 'force-dynamic';

export default async function CampaignsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}/campaigns`);

  const merchant  = await getMerchantBySlug(slug);
  if (!merchant) redirect('/merchant/login');

  const campaigns = await getAllCampaigns(merchant.id);
  const activeCount = campaigns.filter(c => c.status === 'active').length;

  return (
    <DashboardShell
      slug={slug}
      merchantName={merchant.business_name ?? 'My Store'}
      planTier={merchant.plan_tier}
      logoUrl={merchant.logo_url}
      brandColor={merchant.brand_color_primary}
    >
      <CampaignsList
        initialCampaigns={campaigns}
        merchantSlug={slug}
        brandColor={merchant.brand_color_primary}
        totalCount={campaigns.length}
        activeCount={activeCount}
      />
    </DashboardShell>
  );
}
