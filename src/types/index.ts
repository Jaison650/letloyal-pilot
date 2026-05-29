// ─── Merchant ─────────────────────────────────────────────────────────────────
export interface Merchant {
  id:             string;
  email:          string;
  status:         'active' | 'suspended' | 'pending';
  email_verified: boolean;
  created_at:     string;
}

export interface MerchantProfile {
  id:                    string;
  merchant_id:           string;
  slug:                  string;
  business_name:         string | null;
  tagline:               string | null;
  category:              string | null;
  description:           string | null;
  registration_number:   string | null;
  vat_number:            string | null;
  phone_number:          string | null;
  website_url:           string | null;
  instagram_url:         string | null;
  facebook_url:          string | null;
  address:               string | null;
  city:                  string | null;
  country:               string;
  postal_code:           string | null;
  gmap_embed_url:        string | null;
  opening_hours:         OpeningHours | null;
  logo_url:              string | null;
  banner_url:            string | null;
  brand_color_primary:   string;
  brand_color_secondary: string;
  setup_complete:        boolean;
  plan_tier:             string;
  created_at:            string;
  updated_at:            string;
}

export interface OpeningHours {
  monday?:    DayHours;
  tuesday?:   DayHours;
  wednesday?: DayHours;
  thursday?:  DayHours;
  friday?:    DayHours;
  saturday?:  DayHours;
  sunday?:    DayHours;
}

export interface DayHours {
  open:   string;
  close:  string;
  closed: boolean;
}

// ─── Campaign ─────────────────────────────────────────────────────────────────
export interface Campaign {
  id:                         string;
  merchant_id:                string;
  name:                       string;
  description:                string | null;
  campaign_type:              'stamp' | 'points';
  status:                     'draft' | 'active' | 'paused' | 'ended';
  reward_threshold:           number;
  reward_value:               string | null;
  start_date:                 string | null;
  end_date:                   string | null;
  daily_limit_per_customer:   number | null;
  min_spend_per_transaction:  number | null;
  points_per_euro:            number | null;
  rules:                      CampaignRules | null;
  participants_count:         number;
  redemptions_count:          number;
  created_at:                 string;
  updated_at:                 string;
}

export interface CampaignRules {
  pointsPerEuro?:     number;
  minSpend?:          number;
  dailyLimit?:        number;
  bonusDays?:         number[];
  bonusMultiplier?:   number;
  terms?:             string;
}

// ─── Customer ─────────────────────────────────────────────────────────────────
export interface Customer {
  id:                string;
  phone_number:      string | null;
  email:             string | null;
  first_name:        string | null;
  last_name:         string | null;
  status:            'active' | 'suspended';
  marketing_consent: boolean;
  created_at:        string;
}

// ─── Enrollment ───────────────────────────────────────────────────────────────
export interface CustomerEnrollment {
  id:             string;
  customer_id:    string;
  campaign_id:    string;
  stamp_count:    number;
  points_balance: number;
  cycle_number:   number;
  status:         'active' | 'completed' | 'cancelled';
  enrolled_at:    string;
  updated_at:     string;
  // Joined fields
  campaign?:      Campaign;
  merchant?:      Partial<MerchantProfile>;
}

// ─── Visit / Transaction ──────────────────────────────────────────────────────
export interface Visit {
  id:            string;
  customer_id:   string;
  campaign_id:   string;
  merchant_id:   string;
  enrollment_id: string;
  visit_type:    'scan' | 'spend';
  points_earned: number;
  amount_spent:  number | null;
  created_at:    string;
  // Joined
  business_name?: string;
  campaign_name?: string;
}

// ─── Redemption ───────────────────────────────────────────────────────────────
export interface Redemption {
  id:             string;
  customer_id:    string;
  campaign_id:    string;
  enrollment_id:  string;
  otp_code:       string;
  otp_expires_at: string;
  status:         'pending_otp' | 'validated' | 'expired' | 'voided';
  attempts:       number;
  validated_at:   string | null;
  created_at:     string;
}

// ─── Feedback ─────────────────────────────────────────────────────────────────
export interface Feedback {
  id:          string;
  customer_id: string;
  merchant_id: string;
  campaign_id: string | null;
  rating:      number;
  comment:     string | null;
  created_at:  string;
  // Joined
  customer_name?: string;
}

// ─── Broadcast ────────────────────────────────────────────────────────────────
export interface Broadcast {
  id:         string;
  merchant_id: string;
  subject:    string;
  message:    string;
  sent_at:    string;
  recipient_count: number;
}

// ─── Notification ─────────────────────────────────────────────────────────────
export interface Notification {
  id:          string;
  customer_id: string;
  merchant_id: string | null;
  type:        'stamp' | 'points' | 'reward' | 'broadcast' | 'system';
  title:       string;
  message:     string;
  read_at:     string | null;
  created_at:  string;
}

// ─── Admin ────────────────────────────────────────────────────────────────────
export interface AdminUser {
  id:         string;
  email:      string;
  name:       string;
  role:       'super' | 'support';
  status:     'active' | 'suspended';
  created_at: string;
}

// ─── GDPR Consent ─────────────────────────────────────────────────────────────
export interface CookieConsent {
  necessary:  boolean;
  functional: boolean;
  analytics:  boolean;
}

// ─── API Response shapes ──────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  ok:      boolean;
  data?:   T;
  error?:  string;
  message?: string;
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────
export interface MerchantStats {
  todayScans:       number;
  activeCustomers:  number;
  totalRedemptions: number;
  weekScans:        number;
  monthRevenue:     number;
}

export interface PlatformStats {
  totalMerchants:   number;
  activeMerchants:  number;
  totalCustomers:   number;
  totalScans:       number;
  totalRedemptions: number;
}
