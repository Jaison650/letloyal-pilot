import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { queryOne, execute } from '@/lib/db';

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

    const { otp } = await req.json();
    if (!otp || String(otp).length !== 6) {
      return NextResponse.json({ error: 'Enter a valid 6-digit OTP.' }, { status: 400 });
    }

    // Find pending redemption by OTP + campaign belonging to this merchant
    const redemption = await queryOne<{
      id:            string;
      enrollment_id: string;
      campaign_id:   string;
      otp_expires_at: string;
      status:        string;
      attempts:      number;
      customer_name: string;
      reward_value:  string | null;
      campaign_name: string;
    }>(
      `SELECT
         r.id, r.enrollment_id, r.campaign_id,
         r.otp_expires_at, r.status, r.attempts,
         COALESCE(cu.first_name, 'Customer') AS customer_name,
         cam.reward_value,
         cam.name AS campaign_name
       FROM redemptions r
       JOIN customer_enrollments ce ON ce.id = r.enrollment_id
       JOIN campaigns cam ON cam.id = r.campaign_id
       JOIN customers cu  ON cu.id  = ce.customer_id
       WHERE r.otp_code = ?
         AND cam.merchant_id = ?
         AND r.status = 'pending_otp'
       ORDER BY r.created_at DESC LIMIT 1`,
      [String(otp), merchant.id],
    );

    if (!redemption) {
      return NextResponse.json({ error: 'Invalid OTP. Please check the code and try again.' }, { status: 400 });
    }

    // Check expiry
    if (new Date(redemption.otp_expires_at) < new Date()) {
      await execute(`UPDATE redemptions SET status = 'expired' WHERE id = ?`, [redemption.id]);
      return NextResponse.json({ error: 'OTP has expired. Ask the customer to generate a new code.' }, { status: 400 });
    }

    // Check max attempts (defensive — OTP display also tracks)
    if (redemption.attempts >= 3) {
      return NextResponse.json({ error: 'Too many attempts. Ask the customer to generate a new code.' }, { status: 400 });
    }

    // ── Validate ─────────────────────────────────────────────────────────────
    await execute(
      `UPDATE redemptions
       SET status = 'validated', validated_at = NOW()
       WHERE id = ?`,
      [redemption.id],
    );

    // Reset the enrollment so the customer can start a new cycle
    await execute(
      `UPDATE customer_enrollments
       SET stamp_count = 0, points_balance = 0, status = 'active',
           cycle_number = cycle_number + 1
       WHERE id = ?`,
      [redemption.enrollment_id],
    );

    return NextResponse.json({
      ok:           true,
      customerName: redemption.customer_name,
      reward:       redemption.reward_value ?? 'Reward redeemed',
      campaign:     redemption.campaign_name,
    });
  } catch (err) {
    console.error('Validate error:', err);
    return NextResponse.json({ error: 'Validation failed. Please try again.' }, { status: 500 });
  }
}
