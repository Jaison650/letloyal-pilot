import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { spendQRUrl, generateQRDataUrl } from '@/lib/qr';
import { QR_SPEND_EXPIRY_SECONDS, QR_HMAC_SECRET } from '@/lib/constants';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug }   = await params;
    const merchant   = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const body       = await req.json();
    const amountCents: number = body.amount_cents;
    const campaignId: string  = body.campaign_id;

    if (!amountCents || amountCents < 1) {
      return NextResponse.json({ error: 'Invalid amount.' }, { status: 400 });
    }
    if (!campaignId) {
      return NextResponse.json({ error: 'Campaign ID required.' }, { status: 400 });
    }

    const url      = spendQRUrl({
      merchantSlug: slug,
      campaignId,
      amount:       amountCents,
      secret:       QR_HMAC_SECRET,
    });
    const dataUrl  = await generateQRDataUrl(url, 400);
    const expiresAt = Math.floor(Date.now() / 1000) + QR_SPEND_EXPIRY_SECONDS;

    return NextResponse.json({ dataUrl, expiresAt, url });
  } catch (err) {
    console.error('Spend QR error:', err);
    return NextResponse.json({ error: 'Failed to generate QR.' }, { status: 500 });
  }
}
