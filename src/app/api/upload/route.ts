import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { uploadToR2, generateKey, MEDIA_BUCKET } from '@/lib/r2';
import { MAX_LOGO_SIZE_MB, MAX_BANNER_SIZE_MB, ALLOWED_IMAGE_TYPES } from '@/lib/constants';

export async function POST(req: Request) {
  try {
    const merchant = await getMerchantFromRequest(req);
    if (!merchant) return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });

    const formData = await req.formData();
    const file     = formData.get('file') as File | null;
    const folder   = (formData.get('folder') as string) || 'uploads';

    if (!file) return NextResponse.json({ error: 'No file provided.' }, { status: 400 });

    // ── Validate file type ────────────────────────────────────────────────────
    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed: JPEG, PNG, WebP.' },
        { status: 400 },
      );
    }

    // ── Validate file size ────────────────────────────────────────────────────
    const maxMb      = folder === 'banners' ? MAX_BANNER_SIZE_MB : MAX_LOGO_SIZE_MB;
    const maxBytes   = maxMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File too large. Max size: ${maxMb}MB.` },
        { status: 400 },
      );
    }

    // ── Upload to R2 ──────────────────────────────────────────────────────────
    const key    = generateKey(`merchants/${merchant.slug}/${folder}`, file.name);
    const buffer = Buffer.from(await file.arrayBuffer());

    const url = await uploadToR2({
      bucket:      MEDIA_BUCKET,
      key,
      body:        buffer,
      contentType: file.type,
    });

    return NextResponse.json({ ok: true, url, key });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}

export const config = {
  api: { bodyParser: false },
};
