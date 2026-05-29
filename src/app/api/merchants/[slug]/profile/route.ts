import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { execute, queryOne } from '@/lib/db';

// ─── GET /api/merchants/[slug]/profile ────────────────────────────────────────
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const profile = await queryOne<Record<string, unknown>>(
      `SELECT slug, business_name, tagline, category, description,
              phone_number, website_url, instagram_url, facebook_url,
              address, city, country, postal_code,
              gmap_embed_url, opening_hours,
              logo_url, banner_url, brand_color_primary, brand_color_secondary,
              plan_tier, setup_complete
       FROM merchant_profiles
       WHERE merchant_id = ?`,
      [merchant.id],
    );

    if (!profile) return NextResponse.json({ error: 'Profile not found.' }, { status: 404 });

    // Parse JSON opening_hours
    if (profile.opening_hours && typeof profile.opening_hours === 'string') {
      try { profile.opening_hours = JSON.parse(profile.opening_hours as string); } catch { /* leave as-is */ }
    }

    return NextResponse.json({ ok: true, profile });
  } catch (err) {
    console.error('Profile GET error:', err);
    return NextResponse.json({ error: 'Failed to load profile.' }, { status: 500 });
  }
}

// ─── PUT /api/merchants/[slug]/profile ────────────────────────────────────────
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const merchant = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const body = await req.json();
    const {
      tagline,
      address,
      city,
      phone_number,
      website_url,
      instagram_url,
      facebook_url,
      gmap_embed_url,
      logo_url,
      banner_url,
      opening_hours,
    } = body;

    await execute(
      `UPDATE merchant_profiles
       SET tagline        = ?,
           address        = ?,
           city           = ?,
           phone_number   = ?,
           website_url    = ?,
           instagram_url  = ?,
           facebook_url   = ?,
           gmap_embed_url = ?,
           logo_url       = ?,
           banner_url     = ?,
           opening_hours  = ?
       WHERE merchant_id  = ?`,
      [
        tagline        ?? null,
        address        ?? null,
        city           ?? null,
        phone_number   ?? null,
        website_url    ?? null,
        instagram_url  ?? null,
        facebook_url   ?? null,
        gmap_embed_url ?? null,
        logo_url       ?? null,
        banner_url     ?? null,
        opening_hours  ? JSON.stringify(opening_hours) : null,
        merchant.id,
      ],
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Profile PUT error:', err);
    return NextResponse.json({ error: 'Failed to save profile.' }, { status: 500 });
  }
}
