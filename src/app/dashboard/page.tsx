import { redirect } from 'next/navigation';
import { getCustomerFromCookies, isCustomer } from '@/lib/auth';
import { query } from '@/lib/db';
import CustomerShell from '@/components/customer/CustomerShell';
import CardsList from '@/components/customer/CardsList';
import type { EnrolledCard } from '@/app/api/me/cards/route';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const auth = await getCustomerFromCookies();
  if (!auth || !isCustomer(auth)) redirect('/auth/login');

  const cards = await query<EnrolledCard>(
    `SELECT
       ce.id              AS enrollment_id,
       ce.campaign_id,
       ce.stamp_count,
       ce.points_balance,
       ce.cycle_number,
       ce.enrolled_at,
       ce.updated_at AS last_activity_at,
       c.name             AS campaign_name,
       c.campaign_type,
       c.status           AS campaign_status,
       c.reward_threshold,
       c.reward_value,
       mp.business_name,
       mp.slug            AS merchant_slug,
       mp.logo_url,
       mp.brand_color_primary AS brand_color,
       r.otp_code         AS pending_otp,
       r.otp_expires_at
     FROM customer_enrollments ce
     JOIN campaigns c         ON c.id           = ce.campaign_id
     JOIN merchant_profiles mp ON mp.merchant_id = c.merchant_id
     LEFT JOIN redemptions r  ON r.enrollment_id = ce.id
                              AND r.status       = 'pending_otp'
     WHERE ce.customer_id = ?
     ORDER BY ce.updated_at DESC, ce.enrolled_at DESC`,
    [auth.sub],
  );

  return (
    <CustomerShell firstName={auth.firstName}>
      <CardsList initialCards={cards} firstName={auth.firstName} />
    </CustomerShell>
  );
}
