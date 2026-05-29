import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { query, execute } from '@/lib/db';

// ─── POST /api/merchants/[slug]/broadcasts ────────────────────────────────────
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const body = await req.json();
    const subject = (body.subject ?? '').trim();
    const message = (body.message ?? '').trim();

    if (!subject || !message) {
      return NextResponse.json({ error: 'Subject and message are required.' }, { status: 400 });
    }
    if (subject.length > 200) {
      return NextResponse.json({ error: 'Subject must be 200 characters or fewer.' }, { status: 400 });
    }
    if (message.length > 1000) {
      return NextResponse.json({ error: 'Message must be 1000 characters or fewer.' }, { status: 400 });
    }

    // Get all distinct customers enrolled in at least one of this merchant's campaigns
    const recipients = await query<{ customer_id: string }>(
      `SELECT DISTINCT ce.customer_id
       FROM customer_enrollments ce
       JOIN campaigns c ON c.id = ce.campaign_id
       WHERE c.merchant_id = ?`,
      [merchant.id],
    );

    if (recipients.length === 0) {
      return NextResponse.json({ ok: true, sent: 0, message: 'No enrolled customers to notify.' });
    }

    // Insert broadcast record
    await execute(
      `INSERT INTO broadcasts (id, merchant_id, subject, message, recipient_count)
       VALUES (UUID(), ?, ?, ?, ?)`,
      [merchant.id, subject, message, recipients.length],
    );

    return NextResponse.json({ ok: true, sent: recipients.length });
  } catch (err) {
    console.error('Broadcasts POST error:', err);
    return NextResponse.json({ error: 'Failed to send broadcast.' }, { status: 500 });
  }
}
