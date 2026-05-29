export const APP_NAME    = 'LetLoyal';
export const APP_URL     = process.env.NEXT_PUBLIC_APP_URL ?? 'https://pilot.letloyal.com';
export const MEDIA_URL   = process.env.NEXT_PUBLIC_MEDIA_URL   ?? '';
export const REPORTS_URL = process.env.NEXT_PUBLIC_REPORTS_URL ?? '';

// ─── Campaign types ───────────────────────────────────────────────────────────
export const CAMPAIGN_TYPES = {
  STAMP:  'stamp',
  POINTS: 'points',
} as const;

export type CampaignType = typeof CAMPAIGN_TYPES[keyof typeof CAMPAIGN_TYPES];

// ─── Campaign statuses ────────────────────────────────────────────────────────
export const CAMPAIGN_STATUS = {
  DRAFT:  'draft',
  ACTIVE: 'active',
  PAUSED: 'paused',
  ENDED:  'ended',
} as const;

export type CampaignStatus = typeof CAMPAIGN_STATUS[keyof typeof CAMPAIGN_STATUS];

// ─── Redemption statuses ──────────────────────────────────────────────────────
export const REDEMPTION_STATUS = {
  PENDING_OTP: 'pending_otp',
  VALIDATED:   'validated',
  EXPIRED:     'expired',
  VOIDED:      'voided',
} as const;

// ─── Merchant plan tiers ──────────────────────────────────────────────────────
export const PLAN_TIERS = {
  STARTER:  'starter',
  PRO:      'pro',
  BUSINESS: 'business',
} as const;

// ─── Merchant categories ──────────────────────────────────────────────────────
export const MERCHANT_CATEGORIES = [
  'Café & Coffee',
  'Restaurant',
  'Bakery',
  'Bar & Pub',
  'Fast Food',
  'Grocery & Food',
  'Beauty & Spa',
  'Hair Salon',
  'Gym & Fitness',
  'Retail & Fashion',
  'Bookstore',
  'Pharmacy',
  'Pet Shop',
  'Electronics',
  'Florist',
  'Other',
] as const;

// ─── Supported locales ────────────────────────────────────────────────────────
export const LOCALES         = ['en', 'lv'] as const;
export const DEFAULT_LOCALE  = 'en';
export type  Locale          = typeof LOCALES[number];

// ─── Cookie names ─────────────────────────────────────────────────────────────
export const CUSTOMER_COOKIE = 'letloyal_auth';
export const MERCHANT_COOKIE = 'letloyal_merchant';
export const ADMIN_COOKIE    = 'letloyal_admin';
export const LOCALE_COOKIE   = 'NEXT_LOCALE';
export const CONSENT_COOKIE  = 'll_consent';

// ─── Default brand colors ─────────────────────────────────────────────────────
export const DEFAULT_BRAND_PRIMARY   = '#0d9488';
export const DEFAULT_BRAND_SECONDARY = '#14b8a6';

// ─── Pagination ───────────────────────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 20;

// ─── QR Code settings ─────────────────────────────────────────────────────────
export const QR_SPEND_EXPIRY_SECONDS = 600; // 10 minutes
export const QR_HMAC_SECRET = process.env.QR_HMAC_SECRET ?? 'letloyal_qr_dev_secret';

// ─── File upload limits ───────────────────────────────────────────────────────
export const MAX_LOGO_SIZE_MB   = 2;
export const MAX_BANNER_SIZE_MB = 5;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

// ─── Bucket names ─────────────────────────────────────────────────────────────
export const MEDIA_BUCKET   = process.env.R2_BUCKET_MEDIA   ?? 'letloyal-media';
export const REPORTS_BUCKET = process.env.R2_BUCKET_REPORTS ?? 'letloyal-reports';
