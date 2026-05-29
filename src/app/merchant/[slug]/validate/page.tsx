import { redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug } from '@/lib/merchants';
import DashboardShell from '@/components/merchant/DashboardShell';
import RedemptionValidator from '@/components/merchant/RedemptionValidator';

export const dynamic = 'force-dynamic';

export default async function ValidatePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}/validate`);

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
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <h1 className="font-bold text-2xl text-gray-900">Validate Reward</h1>
          <p className="text-gray-500 mt-1 text-sm">Enter the 6-digit code shown on the customer&apos;s screen.</p>
        </div>
        <div className="card">
          <RedemptionValidator merchantSlug={slug} />
        </div>
      </div>
    </DashboardShell>
  );
}
