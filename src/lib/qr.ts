import QRCode from 'qrcode';
import crypto from 'crypto';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://pilot.letloyal.com';

// ─── Generate a QR code as a data URL (PNG base64) ───────────────────────────
export async function generateQRDataUrl(data: string, size = 300): Promise<string> {
  return QRCode.toDataURL(data, {
    width:         size,
    margin:        2,
    color: {
      dark:  '#0f172a',
      light: '#ffffff',
    },
    errorCorrectionLevel: 'H',
  });
}

// ─── Generate a QR code as an SVG string ─────────────────────────────────────
export async function generateQRSvg(data: string, size = 300): Promise<string> {
  return QRCode.toString(data, {
    type:   'svg',
    width:  size,
    margin: 2,
    color: {
      dark:  '#0f172a',
      light: '#ffffff',
    },
    errorCorrectionLevel: 'H',
  });
}

// ─── Visit-based campaign QR URL ─────────────────────────────────────────────
// Simple scan URL — customer scans → POST /api/scan → earn 1 stamp
export function visitQRUrl(merchantSlug: string, campaignId: string): string {
  return `${APP_URL}/scan?m=${merchantSlug}&c=${campaignId}`;
}

// ─── Spend-based campaign QR URL (HMAC-signed) ───────────────────────────────
// Merchant enters amount → signed QR → customer scans → earn points
export function spendQRUrl(opts: {
  merchantSlug: string;
  campaignId:   string;
  amount:       number;
  secret:       string;
}): string {
  const ts        = Date.now();
  const payload   = `${opts.merchantSlug}:${opts.campaignId}:${opts.amount}:${ts}`;
  const signature = crypto
    .createHmac('sha256', opts.secret)
    .update(payload)
    .digest('hex')
    .slice(0, 16);

  const params = new URLSearchParams({
    m:   opts.merchantSlug,
    c:   opts.campaignId,
    amt: String(opts.amount),
    ts:  String(ts),
    sig: signature,
  });
  return `${APP_URL}/scan?${params.toString()}`;
}

// ─── Verify a spend QR signature ─────────────────────────────────────────────
export function verifySpendQR(opts: {
  merchantSlug: string;
  campaignId:   string;
  amount:       number;
  ts:           number;
  sig:          string;
  secret:       string;
}): boolean {
  // Reject QRs older than 10 minutes
  if (Date.now() - opts.ts > 10 * 60 * 1000) return false;

  const payload   = `${opts.merchantSlug}:${opts.campaignId}:${opts.amount}:${opts.ts}`;
  const expected  = crypto
    .createHmac('sha256', opts.secret)
    .update(payload)
    .digest('hex')
    .slice(0, 16);

  return crypto.timingSafeEqual(
    Buffer.from(opts.sig),
    Buffer.from(expected),
  );
}

// ─── Store public page QR ─────────────────────────────────────────────────────
export function storeQRUrl(merchantSlug: string): string {
  return `${APP_URL}/store/${merchantSlug}`;
}
