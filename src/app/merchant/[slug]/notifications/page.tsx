import { redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug } from '@/lib/merchants';
import DashboardShell from '@/components/merchant/DashboardShell';
import NotificationsPanel from '@/components/merchant/NotificationsPanel';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}/notifications`);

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
      <NotificationsPanel merchantSlug={slug} />
    </DashboardShell>
  );
}
