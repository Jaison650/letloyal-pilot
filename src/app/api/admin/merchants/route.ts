import { NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/auth';
import { query } from '@/lib/db';

// ─── GET /api/admin/merchants ─────────────────────────────────────────────────
export async function GET(req: Request) {
  try {
    const admin = await getAdminFromRequest(req);
    if (!admin) return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });

    const url     = new URL(req.url);
    const search  = url.searchParams.get('q') ?? '';
    const status  = url.searchParams.get('status') ?? '';
    const limit   = Math.min(100, parseInt(url.searchParams.get('limit') ?? '50'));
    const offset  = parseInt(url.searchParams.get('offset') ?? '0');

    const where: string[] = ['1=1'];
    const params: unknown[] = [];

    if (search) {
      where.push('(m.email LIKE ? OR p.business_name LIKE ? OR p.slug LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (status) {
      where.push('m.status = ?');
      params.push(status);
    }

    const merchants = await query<{
      id:             string;
      email:          string;
      status:         string;
      email_verified: boolean;
      slug:           string;
      business_name:  string | null;
      plan_tier:      string;
      setup_complete: boolean;
      created_at:     string;
      campaign_count: number;
      customer_count: number;
    }>(
      `SELECT
         m.id, m.email, m.status, m.email_verified, m.created_at,
         p.slug, p.business_name, p.plan_tier, p.setup_complete,
         COALESCE((SELECT COUNT(*) FROM campaigns c WHERE c.merchant_id = m.id), 0) AS campaign_count,
         COALESCE((SELECT COUNT(DISTINCT ce.customer_id)
                   FROM customer_enrollments ce
                   JOIN campaigns c2 ON c2.id = ce.campaign_id
                   WHERE c2.merchant_id = m.id), 0) AS customer_count
       FROM merchants m
       JOIN merchant_profiles p ON p.merchant_id = m.id
       WHERE ${where.join(' AND ')}
       ORDER BY m.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    return NextResponse.json({ ok: true, merchants, total: merchants.length });
  } catch (err) {
    console.error('Admin merchants error:', err);
    return NextResponse.json({ error: 'Failed to load merchants.' }, { status: 500 });
  }
}
