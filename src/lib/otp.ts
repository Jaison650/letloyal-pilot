import { randomInt } from 'crypto';
import { execute, queryOne } from '@/lib/db';

const OTP_EXPIRY_SECONDS = Number(process.env.OTP_EXPIRY_SECONDS ?? 300);
const OTP_MAX_ATTEMPTS   = Number(process.env.OTP_MAX_ATTEMPTS   ?? 3);

/** Generate a cryptographically secure 6-digit OTP */
export function generateOTP(): string {
  return String(randomInt(100000, 999999));
}

/** Create a new OTP redemption record in the DB */
export async function createRedemption(opts: {
  customerId:   string;
  campaignId:   string;
  enrollmentId: string;
}): Promise<{ otpCode: string; expiresAt: Date }> {
  const otpCode  = generateOTP();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);

  await execute(
    `INSERT INTO redemptions
       (customer_id, campaign_id, enrollment_id, otp_code, otp_expires_at, status, attempts)
     VALUES (?, ?, ?, ?, ?, 'pending_otp', 0)`,
    [opts.customerId, opts.campaignId, opts.enrollmentId, otpCode, expiresAt],
  );

  return { otpCode, expiresAt };
}

/** Validate an OTP submitted by a merchant */
export async function validateOTP(opts: {
  campaignId: string;
  otpCode:    string;
}): Promise<{ valid: boolean; reason?: string; redemptionId?: string; customerId?: string }> {
  const row = await queryOne<{
    id:             string;
    customer_id:    string;
    status:         string;
    otp_expires_at: Date;
    attempts:       number;
  }>(
    `SELECT id, customer_id, status, otp_expires_at, attempts
     FROM redemptions
     WHERE campaign_id = ? AND otp_code = ?
     ORDER BY created_at DESC LIMIT 1`,
    [opts.campaignId, opts.otpCode],
  );

  if (!row)                        return { valid: false, reason: 'Invalid code' };
  if (row.status === 'validated')  return { valid: false, reason: 'Already redeemed' };
  if (row.status === 'voided')     return { valid: false, reason: 'Code cancelled' };
  if (new Date() > new Date(row.otp_expires_at)) {
    await execute(`UPDATE redemptions SET status = 'expired' WHERE id = ?`, [row.id]);
    return { valid: false, reason: 'Code expired' };
  }
  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    await execute(`UPDATE redemptions SET status = 'voided' WHERE id = ?`, [row.id]);
    return { valid: false, reason: 'Too many attempts' };
  }

  // Mark as validated
  await execute(
    `UPDATE redemptions SET status = 'validated', validated_at = NOW() WHERE id = ?`,
    [row.id],
  );

  return { valid: true, redemptionId: row.id, customerId: row.customer_id };
}

/** Increment failed attempt counter */
export async function incrementOTPAttempt(redemptionId: string): Promise<void> {
  await execute(
    `UPDATE redemptions SET attempts = attempts + 1 WHERE id = ?`,
    [redemptionId],
  );
}

/** Cancel / void a pending OTP */
export async function voidRedemption(redemptionId: string): Promise<void> {
  await execute(
    `UPDATE redemptions SET status = 'voided' WHERE id = ? AND status = 'pending_otp'`,
    [redemptionId],
  );
}
