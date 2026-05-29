import { redirect } from 'next/navigation';
import { getMerchantFromCookies, isMerchant } from '@/lib/auth';
import { getMerchantBySlug } from '@/lib/merchants';
import DashboardShell from '@/components/merchant/DashboardShell';
import ProfileEditor  from '@/components/merchant/ProfileEditor';
import { Settings } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const auth = await getMerchantFromCookies();
  if (!auth || !isMerchant(auth)) redirect('/merchant/login');
  if (auth.slug !== slug)         redirect(`/merchant/${auth.slug}/settings`);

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
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: `${merchant.brand_color_primary}18` }}
          >
            <Settings size={20} style={{ color: merchant.brand_color_primary }} />
          </div>
          <div>
            <h1 className="font-bold text-2xl text-gray-900">Store Profile</h1>
            <p className="text-sm text-gray-600">Manage your public store page, contact details and opening hours</p>
          </div>
        </div>
      </div>

      <ProfileEditor merchant={merchant} />
    </DashboardShell>
  );
}
