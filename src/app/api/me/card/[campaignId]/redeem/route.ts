import { NextResponse } from 'next/server';
import { getCustomerFromRequest } from '@/lib/auth';
import { queryOne } from '@/lib/db';
import { createRedemption } from '@/lib/otp';

type Ctx = { params: Promise<{ campaignId: string }> };

// ─── POST /api/me/card/[campaignId]/redeem ────────────────────────────────────
// Request a redemption OTP when customer has reached the reward threshold
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { campaignId } = await params;
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const enrollment = await queryOne<{
      id:             string;
      stamp_count:    number;
      points_balance: number;
      reward_threshold: number;
      campaign_type:  'stamp' | 'points';
      reward_value:   string;
    }>(
      `SELECT ce.id, ce.stamp_count, ce.points_balance,
              c.reward_threshold, c.campaign_type, c.reward_value
       FROM customer_enrollments ce
       JOIN campaigns c ON c.id = ce.campaign_id
       WHERE ce.customer_id = ? AND ce.campaign_id = ?`,
      [customer.id, campaignId],
    );

    if (!enrollment) {
      return NextResponse.json({ error: 'Enrollment not found.' }, { status: 404 });
    }

    const progress = enrollment.campaign_type === 'stamp'
      ? enrollment.stamp_count
      : enrollment.points_balance;

    if (progress < enrollment.reward_threshold) {
      return NextResponse.json({ error: 'Reward threshold not yet reached.' }, { status: 409 });
    }

    // Return existing pending OTP if still valid
    const existing = await queryOne<{
      id: string; otp_code: string; otp_expires_at: string;
    }>(
      `SELECT id, otp_code, otp_expires_at FROM redemptions
       WHERE enrollment_id = ? AND status = 'pending_otp'
         AND otp_expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [enrollment.id],
    );

    if (existing) {
      return NextResponse.json({
        ok:           true,
        otp_code:     existing.otp_code,
        otp_expires_at: existing.otp_expires_at,
        reward_value: enrollment.reward_value,
      });
    }

    // Create a new redemption OTP
    const { otpCode, expiresAt } = await createRedemption({
      customerId:   customer.id,
      campaignId,
      enrollmentId: enrollment.id,
    });

    return NextResponse.json({
      ok:             true,
      otp_code:       otpCode,
      otp_expires_at: expiresAt,
      reward_value:   enrollment.reward_value,
    });
  } catch (err) {
    console.error('Redeem OTP error:', err);
    return NextResponse.json({ error: 'Failed to create redemption.' }, { status: 500 });
  }
}
