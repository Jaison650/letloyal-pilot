import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { execute, queryOne } from '@/lib/db';
import { slugify } from '@/lib/utils';

export async function POST(req: Request) {
  try {
    const merchant = await getMerchantFromRequest(req);
    if (!merchant) return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });

    const body = await req.json();
    const {
      business_name, tagline, category, description,
      registration_number, vat_number,
      phone_number, website_url, instagram_url, facebook_url,
      address, city, country, postal_code,
      gmap_embed_url, opening_hours,
      logo_url, banner_url,
      brand_color_primary, brand_color_secondary,
      custom_slug,
    } = body;

    // ── Validate required fields ───────────────────────────────────────────────
    if (!business_name?.trim()) {
      return NextResponse.json({ error: 'Business name is required.' }, { status: 400 });
    }

    // ── Resolve slug ───────────────────────────────────────────────────────────
    let slug = custom_slug?.trim() ? slugify(custom_slug.trim()) : slugify(business_name.trim());

    // Check slug availability (exclude current merchant)
    const taken = await queryOne(
      'SELECT id FROM merchant_profiles WHERE slug = ? AND merchant_id != ?',
      [slug, merchant.id],
    );
    if (taken) {
      // Auto-append a suffix
      const suffix = Math.random().toString(36).slice(2, 6);
      slug = `${slug}-${suffix}`;
    }

    // ── Update profile ─────────────────────────────────────────────────────────
    await execute(
      `UPDATE merchant_profiles SET
         slug                  = ?,
         business_name         = ?,
         tagline               = ?,
         category              = ?,
         description           = ?,
         registration_number   = ?,
         vat_number            = ?,
         phone_number          = ?,
         website_url           = ?,
         instagram_url         = ?,
         facebook_url          = ?,
         address               = ?,
         city                  = ?,
         country               = ?,
         postal_code           = ?,
         gmap_embed_url        = ?,
         opening_hours         = ?,
         logo_url              = ?,
         banner_url            = ?,
         brand_color_primary   = ?,
         brand_color_secondary = ?,
         setup_complete        = TRUE
       WHERE merchant_id = ?`,
      [
        slug,
        business_name.trim(),
        tagline?.trim() || null,
        category?.trim() || null,
        description?.trim() || null,
        registration_number?.trim() || null,
        vat_number?.trim() || null,
        phone_number?.trim() || null,
        website_url?.trim() || null,
        instagram_url?.trim() || null,
        facebook_url?.trim() || null,
        address?.trim() || null,
        city?.trim() || null,
        country?.trim() || 'Latvia',
        postal_code?.trim() || null,
        gmap_embed_url?.trim() || null,
        opening_hours ? JSON.stringify(opening_hours) : null,
        logo_url?.trim() || null,
        banner_url?.trim() || null,
        brand_color_primary || '#0d9488',
        brand_color_secondary || '#14b8a6',
        merchant.id,
      ],
    );

    return NextResponse.json({ ok: true, slug });
  } catch (err) {
    console.error('Onboarding save error:', err);
    return NextResponse.json({ error: 'Failed to save. Please try again.' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const merchant = await getMerchantFromRequest(req);
    if (!merchant) return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });

    const profile = await queryOne(
      `SELECT * FROM merchant_profiles WHERE merchant_id = ?`,
      [merchant.id],
    );

    return NextResponse.json({ ok: true, profile });
  } catch (err) {
    console.error('Onboarding GET error:', err);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
