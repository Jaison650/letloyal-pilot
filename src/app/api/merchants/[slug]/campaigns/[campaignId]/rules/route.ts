import { NextResponse } from 'next/server';
import { getMerchantFromRequest } from '@/lib/auth';
import { queryOne } from '@/lib/db';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string; campaignId: string }> },
) {
  try {
    const { slug, campaignId } = await params;
    const merchant             = await getMerchantFromRequest(req);
    if (!merchant || merchant.slug !== slug) {
      return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 });
    }

    const campaign = await queryOne<{
      rules:             string | null;
      reward_value:      string | null;
      reward_threshold:  number;
      campaign_type:     string;
      min_spend_per_transaction: number | null;
      daily_limit_per_customer:  number | null;
      points_per_euro:           number | null;
      start_date:        string | null;
      end_date:          string | null;
    }>(
      `SELECT rules, reward_value, reward_threshold, campaign_type,
              min_spend_per_transaction, daily_limit_per_customer, points_per_euro,
              start_date, end_date
       FROM campaigns
       WHERE id = ? AND merchant_id = ?`,
      [campaignId, merchant.id],
    );

    if (!campaign) {
      return NextResponse.json({ rules: [] });
    }

    // Build human-readable rules array
    const rules: string[] = [];

    // Parse stored JSON rules
    let storedRules: { terms?: string } = {};
    if (campaign.rules) {
      try { storedRules = JSON.parse(campaign.rules); } catch { /* ignore */ }
    }

    if (campaign.campaign_type === 'stamp') {
      rules.push(`Collect ${campaign.reward_threshold} stamps to earn your reward.`);
    } else {
      const ppEuro = campaign.points_per_euro ?? 1;
      rules.push(`Earn ${ppEuro} point${ppEuro !== 1 ? 's' : ''} per €1 spent.`);
      rules.push(`Reach ${campaign.reward_threshold} points to unlock your reward.`);
    }

    if (campaign.reward_value) {
      rules.push(`Reward: ${campaign.reward_value}`);
    }

    if (campaign.min_spend_per_transaction) {
      rules.push(`Minimum purchase of €${campaign.min_spend_per_transaction.toFixed(2)} per visit.`);
    }

    if (campaign.daily_limit_per_customer) {
      const unit = campaign.campaign_type === 'stamp' ? 'stamp' : 'point';
      rules.push(`Maximum ${campaign.daily_limit_per_customer} ${unit}${campaign.daily_limit_per_customer !== 1 ? 's' : ''} per customer per day.`);
    }

    if (campaign.start_date || campaign.end_date) {
      const start = campaign.start_date ? new Date(campaign.start_date).toLocaleDateString('en-GB') : null;
      const end   = campaign.end_date   ? new Date(campaign.end_date).toLocaleDateString('en-GB')   : null;
      if (start && end) rules.push(`Valid from ${start} to ${end}.`);
      else if (start)   rules.push(`Valid from ${start}.`);
      else if (end)     rules.push(`Valid until ${end}.`);
    }

    if (storedRules.terms) {
      rules.push(storedRules.terms);
    }

    rules.push('Reward cannot be exchanged for cash.');
    rules.push('One reward redemption per qualifying cycle.');

    return NextResponse.json({ rules });
  } catch (err) {
    console.error('Campaign rules error:', err);
    return NextResponse.json({ rules: [] });
  }
}
