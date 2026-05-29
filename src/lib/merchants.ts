import { queryOne, query } from '@/lib/db';
import type { OpeningHours } from '@/types/index';

// ─── Full merchant row (merchants JOIN merchant_profiles) ─────────────────────
export interface MerchantFull {
  // From merchants
  id:             string;
  email:          string;
  status:         string;
  email_verified: boolean;
  // From merchant_profiles
  profile_id:     string;
  slug:           string;
  business_name:  string | null;
  tagline:        string | null;
  category:       string | null;
  description:    string | null;
  phone_number:   string | null;
  website_url:    string | null;
  instagram_url:  string | null;
  facebook_url:   string | null;
  address:        string | null;
  city:           string | null;
  country:        string;
  postal_code:    string | null;
  gmap_embed_url: string | null;
  opening_hours:  OpeningHours | null;
  logo_url:       string | null;
  banner_url:     string | null;
  brand_color_primary:   string;
  brand_color_secondary: string;
  plan_tier:      string;
  setup_complete: boolean;
}

// ─── Campaign row shape ───────────────────────────────────────────────────────
export interface CampaignRow {
  id:                        string;
  merchant_id:               string;
  name:                      string;
  description:               string | null;
  campaign_type:             'stamp' | 'points';
  status:                    'draft' | 'active' | 'paused' | 'ended';
  reward_threshold:          number;
  reward_value:              string | null;
  start_date:                string | null;
  end_date:                  string | null;
  daily_limit_per_customer:  number | null;
  min_spend_per_transaction: number | null;
  points_per_euro:           number | null;
  rules:                     string | null; // JSON string
  participants_count:        number;
  redemptions_count:         number;
}

// ─── Get a merchant by slug (joins merchants + merchant_profiles) ──────────────
export async function getMerchantBySlug(slug: string): Promise<MerchantFull | null> {
  const row = await queryOne<MerchantFull & { opening_hours: string | null }>(
    `SELECT
       m.id, m.email, m.status, m.email_verified,
       p.id         AS profile_id,
       p.slug,
       p.business_name, p.tagline, p.category, p.description,
       p.phone_number, p.website_url, p.instagram_url, p.facebook_url,
       p.address, p.city, p.country, p.postal_code,
       p.gmap_embed_url, p.opening_hours,
       p.logo_url, p.banner_url,
       p.brand_color_primary, p.brand_color_secondary,
       p.plan_tier, p.setup_complete
     FROM merchants m
     JOIN merchant_profiles p ON p.merchant_id = m.id
     WHERE p.slug = ? AND m.status = 'active'`,
    [slug],
  );
  if (!row) return null;
  // Parse JSON opening_hours
  if (row.opening_hours && typeof row.opening_hours === 'string') {
    try { (row as unknown as MerchantFull).opening_hours = JSON.parse(row.opening_hours as unknown as string); }
    catch { (row as unknown as MerchantFull).opening_hours = null; }
  }
  return row as unknown as MerchantFull;
}

// ─── Get merchant by ID ───────────────────────────────────────────────────────
export async function getMerchantById(merchantId: string): Promise<MerchantFull | null> {
  const row = await queryOne<MerchantFull & { opening_hours: string | null }>(
    `SELECT
       m.id, m.email, m.status, m.email_verified,
       p.id         AS profile_id,
       p.slug,
       p.business_name, p.tagline, p.category, p.description,
       p.phone_number, p.website_url, p.instagram_url, p.facebook_url,
       p.address, p.city, p.country, p.postal_code,
       p.gmap_embed_url, p.opening_hours,
       p.logo_url, p.banner_url,
       p.brand_color_primary, p.brand_color_secondary,
       p.plan_tier, p.setup_complete
     FROM merchants m
     JOIN merchant_profiles p ON p.merchant_id = m.id
     WHERE m.id = ? AND m.status = 'active'`,
    [merchantId],
  );
  if (!row) return null;
  if (row.opening_hours && typeof row.opening_hours === 'string') {
    try { (row as unknown as MerchantFull).opening_hours = JSON.parse(row.opening_hours as unknown as string); }
    catch { (row as unknown as MerchantFull).opening_hours = null; }
  }
  return row as unknown as MerchantFull;
}

// ─── Get active campaigns for a merchant ─────────────────────────────────────
export async function getActiveCampaigns(merchantId: string): Promise<CampaignRow[]> {
  return query<CampaignRow>(
    `SELECT id, merchant_id, name, description, campaign_type, status,
            reward_threshold, reward_value, start_date, end_date,
            daily_limit_per_customer, min_spend_per_transaction, points_per_euro,
            rules, participants_count, redemptions_count
     FROM campaigns
     WHERE merchant_id = ? AND status = 'active'
     ORDER BY created_at ASC`,
    [merchantId],
  );
}

// ─── Get all campaigns for a merchant (including non-active) ─────────────────
export async function getAllCampaigns(merchantId: string): Promise<CampaignRow[]> {
  return query<CampaignRow>(
    `SELECT id, merchant_id, name, description, campaign_type, status,
            reward_threshold, reward_value, start_date, end_date,
            daily_limit_per_customer, min_spend_per_transaction, points_per_euro,
            rules, participants_count, redemptions_count
     FROM campaigns
     WHERE merchant_id = ?
     ORDER BY created_at DESC`,
    [merchantId],
  );
}
