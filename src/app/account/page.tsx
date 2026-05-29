import { redirect } from 'next/navigation';
import { getCustomerFromCookies, isCustomer } from '@/lib/auth';
import { queryOne } from '@/lib/db';
import CustomerShell from '@/components/customer/CustomerShell';
import AccountPanel from '@/components/customer/AccountPanel';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const auth = await getCustomerFromCookies();
  if (!auth || !isCustomer(auth)) redirect('/auth/login');

  const customer = await queryOne<{
    first_name:       string | null;
    last_name:        string | null;
    email:            string | null;
    phone_number:     string | null;
    marketing_consent: boolean;
    created_at:       string;
  }>(
    `SELECT first_name, last_name, email, phone_number, marketing_consent, created_at
     FROM customers WHERE id = ?`,
    [auth.sub],
  );

  if (!customer) redirect('/auth/login');

  return (
    <CustomerShell firstName={auth.firstName}>
      <AccountPanel customer={customer} customerId={auth.sub} />
    </CustomerShell>
  );
}
