import { redirect } from 'next/navigation';
import { getAdminFromCookies, isAdmin } from '@/lib/auth';
import AdminShell from '@/components/admin/AdminShell';
import MerchantsTable from '@/components/admin/MerchantsTable';

export const dynamic = 'force-dynamic';

export default async function AdminMerchantsPage() {
  const auth = await getAdminFromCookies();
  if (!auth || !isAdmin(auth)) redirect('/admin/login');

  return (
    <AdminShell adminName={auth.name} role={auth.role}>
      <MerchantsTable />
    </AdminShell>
  );
}
