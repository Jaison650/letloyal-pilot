import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const R2 = new S3Client({
  region:   'auto',
  endpoint: process.env.R2_ENDPOINT ?? '',
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID     ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
  },
});

export const MEDIA_BUCKET   = process.env.R2_BUCKET_MEDIA   ?? 'letloyal-media';
export const REPORTS_BUCKET = process.env.R2_BUCKET_REPORTS ?? 'letloyal-reports';
export const MEDIA_URL      = process.env.NEXT_PUBLIC_MEDIA_URL   ?? '';
export const REPORTS_URL    = process.env.NEXT_PUBLIC_REPORTS_URL ?? '';

// ─── Upload a file buffer ─────────────────────────────────────────────────────
export async function uploadToR2(opts: {
  bucket:      string;
  key:         string;
  body:        Buffer | Uint8Array;
  contentType: string;
}): Promise<string> {
  await R2.send(
    new PutObjectCommand({
      Bucket:      opts.bucket,
      Key:         opts.key,
      Body:        opts.body,
      ContentType: opts.contentType,
      CacheControl: 'public, max-age=31536000',
    }),
  );
  const baseUrl = opts.bucket === REPORTS_BUCKET ? REPORTS_URL : MEDIA_URL;
  return `${baseUrl}/${opts.key}`;
}

// ─── Delete a file ────────────────────────────────────────────────────────────
export async function deleteFromR2(bucket: string, key: string): Promise<void> {
  await R2.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

// ─── Generate a presigned upload URL (for client-side uploads) ────────────────
export async function getUploadPresignedUrl(opts: {
  bucket:      string;
  key:         string;
  contentType: string;
  expiresIn?:  number;
}): Promise<string> {
  const cmd = new PutObjectCommand({
    Bucket:      opts.bucket,
    Key:         opts.key,
    ContentType: opts.contentType,
  });
  return getSignedUrl(R2, cmd, { expiresIn: opts.expiresIn ?? 300 });
}

// ─── Build public URL from key ────────────────────────────────────────────────
export function mediaUrl(key: string): string {
  return `${MEDIA_URL}/${key}`;
}

export function reportUrl(key: string): string {
  return `${REPORTS_URL}/${key}`;
}

// ─── Extract R2 key from full URL ─────────────────────────────────────────────
export function keyFromUrl(url: string): string {
  return url.split('/').slice(3).join('/');
}

// ─── Generate a unique file key ───────────────────────────────────────────────
export function generateKey(folder: string, fileName: string): string {
  const ext       = fileName.split('.').pop() ?? 'bin';
  const timestamp = Date.now();
  const random    = Math.random().toString(36).slice(2, 8);
  return `${folder}/${timestamp}-${random}.${ext}`;
}
