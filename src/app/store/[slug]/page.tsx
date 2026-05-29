import { notFound } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Globe, Phone, Clock, Star, QrCode, ArrowRight } from 'lucide-react';
import { getMerchantBySlug, getActiveCampaigns } from '@/lib/merchants';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const merchant = await getMerchantBySlug(slug);
  if (!merchant) return { title: 'Store Not Found' };
  return {
    title:       `${merchant.business_name ?? slug} — LetLoyal`,
    description: merchant.tagline ?? `Earn loyalty rewards at ${merchant.business_name}.`,
    openGraph: {
      title:       merchant.business_name ?? slug,
      description: merchant.tagline ?? '',
      images:      merchant.banner_url ? [merchant.banner_url] : [],
    },
  };
}

function formatHours(hours: Record<string, { open: string; close: string; closed: boolean }> | null) {
  if (!hours) return null;
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const labels: Record<string, string> = {
    monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
    friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
  };
  return days.map(d => ({
    day: labels[d],
    info: hours[d]?.closed ? 'Closed' : `${hours[d]?.open ?? ''} – ${hours[d]?.close ?? ''}`,
    closed: hours[d]?.closed ?? true,
  }));
}

export default async function StorePage({ params }: Props) {
  const { slug } = await params;

  const merchant = await getMerchantBySlug(slug);
  if (!merchant) notFound();

  const activeCampaigns = await getActiveCampaigns(merchant.id);
  const hours            = formatHours(merchant.opening_hours as Record<string, { open: string; close: string; closed: boolean }> | null);
  const color            = merchant.brand_color_primary || '#0d9488';
  const initial          = merchant.business_name?.[0]?.toUpperCase() ?? 'S';

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero banner */}
      <div className="relative" style={{ minHeight: 200 }}>
        {merchant.banner_url ? (
          <img src={merchant.banner_url} alt="" className="w-full h-52 object-cover" />
        ) : (
          <div className="w-full h-52" style={{ background: `linear-gradient(135deg, ${color} 0%, ${color}99 100%)` }} />
        )}
        {/* Back link */}
        <Link href="/" className="absolute top-4 left-4 bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-semibold text-gray-700 hover:bg-white transition-colors">
          ← LetLoyal
        </Link>
      </div>

      {/* Profile card */}
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-3xl shadow-sm -mt-8 relative p-6">
          <div className="flex items-start gap-4">
            {/* Logo */}
            {merchant.logo_url ? (
              <img
                src={merchant.logo_url}
                alt=""
                className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-md shrink-0"
              />
            ) : (
              <div
                className="w-20 h-20 rounded-2xl border-4 border-white shadow-md flex items-center justify-center text-white text-3xl font-black shrink-0"
                style={{ backgroundColor: color }}
              >
                {initial}
              </div>
            )}

            <div className="flex-1 min-w-0 pt-1">
              <h1 className="font-black text-2xl text-gray-900 leading-tight">{merchant.business_name}</h1>
              {merchant.tagline && (
                <p className="text-gray-500 text-sm mt-0.5">{merchant.tagline}</p>
              )}
              {merchant.category && (
                <span className="inline-block mt-2 px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-semibold rounded-full">
                  {merchant.category}
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {merchant.description && (
            <p className="text-gray-600 text-sm mt-5 leading-relaxed">{merchant.description}</p>
          )}

          {/* Join CTA */}
          <div className="mt-6">
            <Link
              href={`/auth/signup?redirect=/store/${slug}`}
              className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl text-white font-bold shadow-md hover:shadow-lg transition-all text-sm"
              style={{ backgroundColor: color }}
            >
              <QrCode size={18} /> Scan QR to Earn Rewards <ArrowRight size={16} />
            </Link>
            <p className="text-xs text-gray-400 text-center mt-2">Already a member? <Link href="/auth/login" className="text-teal-600 hover:underline">Sign in</Link></p>
          </div>
        </div>

        {/* Active campaigns */}
        {activeCampaigns.length > 0 && (
          <section className="mt-6">
            <h2 className="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2">
              <Star size={18} className="text-teal-600" /> Active Loyalty Programmes
            </h2>
            <div className="space-y-4">
              {activeCampaigns.map(c => (
                <div key={c.id} className="bg-white rounded-2xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-gray-900">{c.name}</p>
                      <p className="text-xs text-teal-600 font-semibold mt-0.5">
                        {c.campaign_type === 'stamp' ? '🎟 Stamp Card' : '⭐ Points & Spend'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-black text-xl text-gray-900">{c.reward_threshold}</p>
                      <p className="text-xs text-gray-400">{c.campaign_type === 'stamp' ? 'stamps' : 'points'}</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-700">
                    Earn <span className="font-semibold">{c.reward_threshold}</span>{' '}
                    {c.campaign_type === 'stamp' ? 'stamps' : 'points'} →{' '}
                    <span className="text-teal-600 font-semibold">{c.reward_value}</span>
                    {c.campaign_type === 'points' && c.points_per_euro && (
                      <span className="text-xs text-gray-400 ml-1">({c.points_per_euro} pts/€)</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Contact + hours */}
        <section className="mt-6 bg-white rounded-2xl p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-gray-900">Contact &amp; Hours</h2>

          {merchant.address && (
            <div className="flex items-start gap-3 text-sm text-gray-600">
              <MapPin size={15} className="text-gray-400 shrink-0 mt-0.5" />
              <p>{merchant.address}{merchant.city ? `, ${merchant.city}` : ''}</p>
            </div>
          )}

          {merchant.phone_number && (
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Phone size={15} className="text-gray-400 shrink-0" />
              <a href={`tel:${merchant.phone_number}`} className="hover:text-teal-600">{merchant.phone_number}</a>
            </div>
          )}

          {merchant.website_url && (
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Globe size={15} className="text-gray-400 shrink-0" />
              <a href={merchant.website_url} target="_blank" rel="noopener noreferrer" className="hover:text-teal-600 truncate">
                {merchant.website_url.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}

          {hours && (
            <div className="flex items-start gap-3">
              <Clock size={15} className="text-gray-400 shrink-0 mt-0.5" />
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-600">
                {hours.map(({ day, info, closed }) => (
                  <div key={day} className="flex justify-between gap-4">
                    <span className="font-medium text-gray-500">{day}</span>
                    <span className={closed ? 'text-gray-300' : 'text-gray-700'}>{info}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {merchant.gmap_embed_url && (
            <div className="rounded-xl overflow-hidden mt-2">
              <iframe
                src={merchant.gmap_embed_url}
                width="100%"
                height="200"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                className="block"
              />
            </div>
          )}
        </section>

        <div className="pb-8" />
      </div>
    </div>
  );
}
