import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { queryOne } from '@/lib/db';

// ─── Secrets ──────────────────────────────────────────────────────────────────
const CUSTOMER_SECRET = process.env.JWT_SECRET_CUSTOMER ?? 'dev_customer_secret';
const MERCHANT_SECRET = process.env.JWT_SECRET_MERCHANT ?? 'dev_merchant_secret';
const ADMIN_SECRET    = process.env.JWT_SECRET_ADMIN    ?? 'dev_admin_secret';

// ─── Cookie names ─────────────────────────────────────────────────────────────
export const CUSTOMER_COOKIE = 'letloyal_auth';
export const MERCHANT_COOKIE = 'letloyal_merchant';
export const ADMIN_COOKIE    = 'letloyal_admin';

// ─── Token payload shapes ─────────────────────────────────────────────────────
export interface CustomerPayload {
  sub:       string;
  type:      'customer';
  firstName: string;
  email?:    string;
  phone?:    string;
}

export interface MerchantPayload {
  sub:          string;
  type:         'merchant';
  slug:         string;
  businessName: string;
  plan:         string;
}

export interface AdminPayload {
  sub:  string;
  type: 'admin';
  role: 'super' | 'support';
  name: string;
}

export type TokenPayload = CustomerPayload | MerchantPayload | AdminPayload;

// ─── DB row shapes ────────────────────────────────────────────────────────────
export interface CustomerRow {
  id:               string;
  phone_number:     string | null;
  email:            string | null;
  first_name:       string | null;
  last_name:        string | null;
  status:           string;
  marketing_consent: boolean;
  created_at:       string;
}

export interface MerchantRow {
  id:             string;
  email:          string;
  status:         string;
  email_verified: boolean;
  slug:           string;
  business_name:  string | null;
  category:       string | null;
  logo_url:       string | null;
  brand_color_primary: string;
  plan_tier:      string;
  setup_complete: boolean;
}

export interface AdminRow {
  id:     string;
  email:  string;
  name:   string;
  role:   'super' | 'support';
  status: string;
}

// ─── JWT helpers ──────────────────────────────────────────────────────────────
function secretFor(type: 'customer' | 'merchant' | 'admin'): string {
  if (type === 'merchant') return MERCHANT_SECRET;
  if (type === 'admin')    return ADMIN_SECRET;
  return CUSTOMER_SECRET;
}

export function signCustomerToken(payload: CustomerPayload): string {
  return jwt.sign(payload, CUSTOMER_SECRET, { expiresIn: '30d' } as jwt.SignOptions);
}

export function signMerchantToken(payload: MerchantPayload): string {
  return jwt.sign(payload, MERCHANT_SECRET, { expiresIn: '7d' } as jwt.SignOptions);
}

export function signAdminToken(payload: AdminPayload): string {
  return jwt.sign(payload, ADMIN_SECRET, { expiresIn: '12h' } as jwt.SignOptions);
}

export function verifyToken(token: string, type: 'customer' | 'merchant' | 'admin'): TokenPayload | null {
  try {
    return jwt.verify(token, secretFor(type)) as TokenPayload;
  } catch {
    return null;
  }
}

// ─── Password helpers ─────────────────────────────────────────────────────────
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// ─── Cookie options ───────────────────────────────────────────────────────────
const isProd = process.env.NODE_ENV === 'production';

export const customerCookieOpts = {
  name:     CUSTOMER_COOKIE,
  httpOnly: true,
  secure:   isProd,
  sameSite: 'lax' as const,
  maxAge:   60 * 60 * 24 * 30,
  path:     '/',
};

export const merchantCookieOpts = {
  name:     MERCHANT_COOKIE,
  httpOnly: true,
  secure:   isProd,
  sameSite: 'lax' as const,
  maxAge:   60 * 60 * 24 * 7,
  path:     '/',
};

export const adminCookieOpts = {
  name:     ADMIN_COOKIE,
  httpOnly: true,
  secure:   isProd,
  sameSite: 'lax' as const,
  maxAge:   60 * 60 * 12,
  path:     '/',
};

// ─── Server Component / Route Handler helpers ─────────────────────────────────
export async function getCustomerFromCookies(): Promise<TokenPayload | null> {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token, 'customer');
}

export async function getMerchantFromCookies(): Promise<TokenPayload | null> {
  const store = await cookies();
  const token = store.get(MERCHANT_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token, 'merchant');
}

export async function getAdminFromCookies(): Promise<TokenPayload | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token, 'admin');
}

// ─── Extract cookie from raw Request (Route Handlers) ─────────────────────────
function extractCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
}

export async function getCustomerFromRequest(req: Request): Promise<CustomerRow | null> {
  const token   = extractCookie(req, CUSTOMER_COOKIE);
  if (!token) return null;
  const payload = verifyToken(token, 'customer');
  if (!payload || !isCustomer(payload)) return null;
  return queryOne<CustomerRow>(
    `SELECT id, phone_number, email, first_name, last_name, status, marketing_consent, created_at
     FROM customers WHERE id = ? AND status = 'active'`,
    [payload.sub],
  );
}

export async function getMerchantFromRequest(req: Request): Promise<MerchantRow | null> {
  const token   = extractCookie(req, MERCHANT_COOKIE);
  if (!token) return null;
  const payload = verifyToken(token, 'merchant');
  if (!payload || !isMerchant(payload)) return null;
  return queryOne<MerchantRow>(
    `SELECT m.id, m.email, m.status, m.email_verified,
            p.slug, p.business_name, p.category, p.logo_url,
            p.brand_color_primary, p.plan_tier, p.setup_complete
     FROM merchants m
     JOIN merchant_profiles p ON p.merchant_id = m.id
     WHERE m.id = ? AND m.status = 'active'`,
    [payload.sub],
  );
}

export async function getAdminFromRequest(req: Request): Promise<AdminRow | null> {
  const token   = extractCookie(req, ADMIN_COOKIE);
  if (!token) return null;
  const payload = verifyToken(token, 'admin');
  if (!payload || !isAdmin(payload)) return null;
  return queryOne<AdminRow>(
    `SELECT id, email, name, role, status FROM admin_users WHERE id = ? AND status = 'active'`,
    [payload.sub],
  );
}

// ─── Type guards ──────────────────────────────────────────────────────────────
export function isCustomer(p: TokenPayload): p is CustomerPayload {
  return p.type === 'customer';
}
export function isMerchant(p: TokenPayload): p is MerchantPayload {
  return p.type === 'merchant';
}
export function isAdmin(p: TokenPayload): p is AdminPayload {
  return p.type === 'admin';
}
