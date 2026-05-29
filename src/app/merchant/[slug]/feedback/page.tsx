import { redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug } from '@/lib/merchants';
import DashboardShell from '@/components/merchant/DashboardShell';
import FeedbackPanel from '@/components/merchant/FeedbackPanel';

export const dynamic = 'force-dynamic';

export default async function FeedbackPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}/feedback`);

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
      <FeedbackPanel merchantSlug={slug} />
    </DashboardShell>
  );
}
