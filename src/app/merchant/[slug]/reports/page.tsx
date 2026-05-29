import { redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug } from '@/lib/merchants';
import DashboardShell from '@/components/merchant/DashboardShell';
import ReportsPanel from '@/components/merchant/ReportsPanel';

export const dynamic = 'force-dynamic';

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}/reports`);

  const merchant = await getMerchantBySlug(slug);
  if (!merchant) redirect('/merchant/login');

  return (
    <DashboardShell
      slug={slug}
      merchantName={merchant.business_name ?? 'My Store'}
      planTier={merchant.plan_tier}
      logoUrl={merchant.logo_url}
      brandColor={merchant.brand_color_primary}
    >
      <ReportsPanel merchantSlug={slug} />
    </DashboardShell>
  );
}
