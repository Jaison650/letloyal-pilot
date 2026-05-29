import { NextResponse } from 'next/server';
import { getCustomerFromRequest } from '@/lib/auth';
import { query } from '@/lib/db';

export interface EnrolledCard {
  enrollment_id:      string;
  campaign_id:        string;
  campaign_name:      string;
  campaign_type:      'stamp' | 'points';
  campaign_status:    string;
  reward_threshold:   number;
  reward_value:       string;
  stamp_count:        number;
  points_balance:     number;
  cycle_number:       number;
  enrolled_at:        string;
  last_activity_at:   string | null;
  business_name:      string;
  merchant_slug:      string;
  logo_url:           string | null;
  brand_color:        string;
  // Pending redemption (if threshold reached)
  pending_otp:        string | null;
  otp_expires_at:     string | null;
}

// ─── GET /api/me/cards ────────────────────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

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
      [customer.id],
    );

    return NextResponse.json({ ok: true, cards });
  } catch (err) {
    console.error('Me/cards error:', err);
    return NextResponse.json({ error: 'Failed to load cards.' }, { status: 500 });
  }
}
