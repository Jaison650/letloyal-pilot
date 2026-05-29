import { redirect } from 'next/navigation';
import { getCustomerFromCookies, isCustomer } from '@/lib/auth';
import ScanProcessor from '@/app/scan/ScanProcessor';

export const dynamic = 'force-dynamic';

export default async function ScanPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; c?: string; amt?: string; ts?: string; sig?: string }>;
}) {
  const sp = await searchParams;
  const { m, c, amt, ts, sig } = sp;

  if (!m || !c) redirect('/dashboard');

  const auth = await getCustomerFromCookies();
  if (!auth || !isCustomer(auth)) {
    const scanUrl = `/scan?m=${m}&c=${c}${amt ? `&amt=${amt}` : ''}${ts ? `&ts=${ts}` : ''}${sig ? `&sig=${sig}` : ''}`;
    redirect(`/auth/login?redirect=${encodeURIComponent(scanUrl)}`);
  }

  return (
    <ScanProcessor m={m} c={c} amt={amt} ts={ts} sig={sig} />
  );
}
