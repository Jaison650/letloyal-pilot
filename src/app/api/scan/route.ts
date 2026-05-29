import { NextResponse } from 'next/server';
import { getCustomerFromRequest } from '@/lib/auth';
import { queryOne, execute } from '@/lib/db';
import { verifySpendQR } from '@/lib/qr';
import { QR_HMAC_SECRET } from '@/lib/constants';
import { createRedemption } from '@/lib/otp';

// ─── POST /api/scan ───────────────────────────────────────────────────────────
// Body: { m: merchantSlug, c: campaignId, amt?, ts?, sig? }
export async function POST(req: Request) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
    }

    const body = await req.json();
    const { m: merchantSlug, c: campaignId, amt, ts, sig } = body;

    if (!merchantSlug || !campaignId) {
      return NextResponse.json({ error: 'Invalid QR code.' }, { status: 400 });
    }

    // Fetch campaign via merchant slug
    const campaign = await queryOne<{
      id:                        string;
      merchant_id:               string;
      name:                      string;
      campaign_type:             'stamp' | 'points';
      status:                    string;
      reward_threshold:          number;
      reward_value:              string;
      start_date:                string | null;
      end_date:                  string | null;
      daily_limit_per_customer:  number | null;
      min_spend_per_transaction: number | null;
      points_per_euro:           number | null;
      business_name:             string;
      logo_url:                  string | null;
      brand_color_primary:       string;
      merchant_slug:             string;
    }>(
      `SELECT c.id, c.merchant_id, c.name, c.campaign_type, c.status,
              c.reward_threshold, c.reward_value, c.start_date, c.end_date,
              c.daily_limit_per_customer, c.min_spend_per_transaction, c.points_per_euro,
              mp.business_name, mp.logo_url, mp.brand_color_primary, mp.slug AS merchant_slug
       FROM campaigns c
       JOIN merchant_profiles mp ON mp.merchant_id = c.merchant_id
       WHERE c.id = ? AND mp.slug = ? AND c.status = 'active'`,
      [campaignId, merchantSlug],
    );

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found or inactive.' }, { status: 404 });
    }

    // Date range validation
    const now = new Date();
    if (campaign.start_date && new Date(campaign.start_date) > now) {
      return NextResponse.json({ error: 'This campaign has not started yet.' }, { status: 409 });
    }
    if (campaign.end_date && new Date(campaign.end_date) < now) {
      return NextResponse.json({ error: 'This campaign has ended.' }, { status: 409 });
    }

    // Points campaign: verify HMAC-signed QR
    let amountEuro   = 0;
    let pointsEarned = 0;

    if (campaign.campaign_type === 'points') {
      if (!amt || !ts || !sig) {
        return NextResponse.json({ error: 'Invalid points QR code.' }, { status: 400 });
      }
      const valid = verifySpendQR({
        merchantSlug, campaignId,
        amount: Number(amt), ts: Number(ts), sig: String(sig),
        secret: QR_HMAC_SECRET,
      });
      if (!valid) {
        return NextResponse.json({
          error: 'QR code expired or invalid. Ask the merchant to generate a new one.',
        }, { status: 400 });
      }
      // amt is amount_cents; convert to decimal for storage
      amountEuro = Number(amt) / 100;
      if (campaign.min_spend_per_transaction && amountEuro < campaign.min_spend_per_transaction) {
        return NextResponse.json({
          error: `Minimum spend of €${Number(campaign.min_spend_per_transaction).toFixed(2)} required.`,
        }, { status: 409 });
      }
      pointsEarned = Math.floor(amountEuro * (campaign.points_per_euro ?? 1));
    }

    // Get or create enrollment (trigger auto-increments participants_count on INSERT)
    const existing = await queryOne<{
      id:             string;
      stamp_count:    number;
      points_balance: number;
      cycle_number:   number;
    }>(
      `SELECT id, stamp_count, points_balance, cycle_number
       FROM customer_enrollments WHERE customer_id = ? AND campaign_id = ?`,
      [customer.id, campaignId],
    );

    let enrollment = existing;

    if (!enrollment) {
      const newId = crypto.randomUUID();
      await execute(
        `INSERT INTO customer_enrollments
           (id, customer_id, campaign_id, stamp_count, points_balance, cycle_number)
         VALUES (?, ?, ?, 0, 0, 1)`,
        [newId, customer.id, campaignId],
      );
      enrollment = { id: newId, stamp_count: 0, points_balance: 0, cycle_number: 1 };
    }

    // Daily limit check
    if (campaign.daily_limit_per_customer) {
      const todayCount = await queryOne<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM visits
         WHERE customer_id = ? AND campaign_id = ? AND DATE(created_at) = CURDATE()`,
        [customer.id, campaignId],
      );
      if ((todayCount?.cnt ?? 0) >= campaign.daily_limit_per_customer) {
        return NextResponse.json({
          error: `Daily limit of ${campaign.daily_limit_per_customer} reached. Come back tomorrow!`,
        }, { status: 429 });
      }
    }

    // Record visit (visits table schema: visit_type, amount_spent DECIMAL, points_earned)
    await execute(
      `INSERT INTO visits
         (id, customer_id, campaign_id, merchant_id, enrollment_id, visit_type, points_earned, amount_spent)
       VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer.id,
        campaignId,
        campaign.merchant_id,
        enrollment.id,
        campaign.campaign_type === 'points' ? 'spend' : 'scan',
        campaign.campaign_type === 'points' ? pointsEarned : 1,
        campaign.campaign_type === 'points' ? amountEuro : null,
      ],
    );

    // Update enrollment progress (updated_at auto-updates via ON UPDATE)
    let newStampCount  = enrollment.stamp_count;
    let newPoints      = enrollment.points_balance;

    if (campaign.campaign_type === 'stamp') {
      newStampCount += 1;
      await execute(
        `UPDATE customer_enrollments SET stamp_count = ? WHERE id = ?`,
        [newStampCount, enrollment.id],
      );
    } else {
      newPoints += pointsEarned;
      await execute(
        `UPDATE customer_enrollments SET points_balance = ? WHERE id = ?`,
        [newPoints, enrollment.id],
      );
    }

    // Check if reward threshold reached
    const progress         = campaign.campaign_type === 'stamp' ? newStampCount : newPoints;
    const thresholdReached = progress >= campaign.reward_threshold;

    // Auto-create redemption OTP if threshold reached and no pending one exists
    let otpCode:     string | null = null;
    let otpExpiresAt: Date  | null = null;

    if (thresholdReached) {
      const pendingRedemption = await queryOne<{ id: string }>(
        `SELECT id FROM redemptions
         WHERE enrollment_id = ? AND status = 'pending_otp' LIMIT 1`,
        [enrollment.id],
      );
      if (!pendingRedemption) {
        const r  = await createRedemption({
          customerId:   customer.id,
          campaignId,
          enrollmentId: enrollment.id,
        });
        otpCode      = r.otpCode;
        otpExpiresAt = r.expiresAt;
      }
    }

    return NextResponse.json({
      ok:                true,
      campaign_type:     campaign.campaign_type,
      campaign_name:     campaign.name,
      reward_value:      campaign.reward_value,
      reward_threshold:  campaign.reward_threshold,
      stamp_count:       newStampCount,
      points_balance:    newPoints,
      points_earned:     pointsEarned,
      amount_euro:       amountEuro,
      threshold_reached: thresholdReached,
      enrollment_id:     enrollment.id,
      merchant_name:     campaign.business_name,
      logo_url:          campaign.logo_url,
      brand_color:       campaign.brand_color_primary,
      ...(otpCode ? { otp_code: otpCode, otp_expires_at: otpExpiresAt } : {}),
    });
  } catch (err) {
    console.error('Scan error:', err);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
