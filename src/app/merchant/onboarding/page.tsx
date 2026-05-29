'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2, MapPin, Palette, CheckCircle,
  Upload, AlertCircle, ChevronRight, ChevronLeft,
  Globe, Instagram, Facebook, Phone, Clock, Sparkles,
} from 'lucide-react';
import Logo from '@/components/ui/Logo';
import Button from '@/components/ui/Button';
import { MERCHANT_CATEGORIES } from '@/lib/constants';
import { slugify } from '@/lib/utils';

const STEPS = [
  { id: 1, label: 'Business Info', icon: Building2 },
  { id: 2, label: 'Location',      icon: MapPin     },
  { id: 3, label: 'Branding',      icon: Palette    },
  { id: 4, label: 'Review',        icon: CheckCircle },
];

const DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const DAY_LABELS: Record<string, string> = {
  monday:'Mon', tuesday:'Tue', wednesday:'Wed', thursday:'Thu',
  friday:'Fri', saturday:'Sat', sunday:'Sun',
};

const DEFAULT_HOURS = Object.fromEntries(
  DAYS.map((d) => [d, { open: '09:00', close: '18:00', closed: d === 'sunday' }]),
);

export default function OnboardingPage() {
  const router  = useRouter();
  const [step,  setStep]  = useState(1);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // ── Step 1: Business Info ──────────────────────────────────────────────────
  const [businessName,  setBusinessName]  = useState('');
  const [category,      setCategory]      = useState('');
  const [tagline,       setTagline]       = useState('');
  const [description,   setDescription]  = useState('');
  const [contactPhone,  setContactPhone] = useState('');
  const [website,       setWebsite]      = useState('');
  const [instagram,     setInstagram]    = useState('');
  const [facebook,      setFacebook]     = useState('');

  // ── Step 2: Location ───────────────────────────────────────────────────────
  const [address,    setAddress]    = useState('');
  const [city,       setCity]       = useState('');
  const [country,    setCountry]    = useState('Latvia');
  const [postalCode, setPostalCode] = useState('');
  const [gmapUrl,    setGmapUrl]    = useState('');
  const [hours,      setHours]      = useState<Record<string, { open: string; close: string; closed: boolean }>>(DEFAULT_HOURS);

  // ── Step 3: Branding ──────────────────────────────────────────────────────
  const [logoUrl,    setLogoUrl]    = useState('');
  const [bannerUrl,  setBannerUrl]  = useState('');
  const [colorPrimary,   setColorPrimary]   = useState('#0d9488');
  const [colorSecondary, setColorSecondary] = useState('#14b8a6');

  const logoRef   = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);
  const [logoPreview,   setLogoPreview]   = useState('');
  const [bannerPreview, setBannerPreview] = useState('');
  const [uploadingLogo,   setUploadingLogo]   = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  async function uploadFile(file: File, folder: string): Promise<string> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', folder);
    const res  = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data.url as string;
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoPreview(URL.createObjectURL(file));
    setUploadingLogo(true);
    try {
      const url = await uploadFile(file, 'logos');
      setLogoUrl(url);
    } catch { setError('Logo upload failed. Please try again.'); }
    finally { setUploadingLogo(false); }
  }

  async function handleBannerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBannerPreview(URL.createObjectURL(file));
    setUploadingBanner(true);
    try {
      const url = await uploadFile(file, 'banners');
      setBannerUrl(url);
    } catch { setError('Banner upload failed. Please try again.'); }
    finally { setUploadingBanner(false); }
  }

  function validateStep(): string | null {
    if (step === 1) {
      if (!businessName.trim()) return 'Business name is required.';
      if (!category)            return 'Please select a category.';
    }
    return null;
  }

  function handleNext() {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError('');
    setStep((s) => Math.min(s + 1, 4));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      const res  = await fetch('/api/merchant/onboarding', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          business_name:    businessName.trim(),
          category,
          tagline:          tagline.trim() || null,
          description:      description.trim() || null,
          phone_number:     contactPhone.trim() || null,
          website_url:      website.trim() || null,
          instagram_url:    instagram.trim() || null,
          facebook_url:     facebook.trim() || null,
          address:          address.trim() || null,
          city:             city.trim() || null,
          country,
          postal_code:      postalCode.trim() || null,
          gmap_embed_url:   gmapUrl.trim() || null,
          opening_hours:    hours,
          logo_url:         logoUrl || null,
          banner_url:       bannerUrl || null,
          brand_color_primary:   colorPrimary,
          brand_color_secondary: colorSecondary,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      router.push(`/merchant/${data.slug}`);
    } catch {
      setError('Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const preview_slug = slugify(businessName || 'my-store');

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <Logo size={28} />
          <p className="text-sm text-gray-500">Step {step} of {STEPS.length}</p>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-teal-500 transition-all duration-500"
            style={{ width: `${(step / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Step tabs */}
      <div className="max-w-2xl mx-auto px-4 pt-6">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active   = step === s.id;
            const complete = step > s.id;
            return (
              <button
                key={s.id}
                onClick={() => step > s.id && setStep(s.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  active   ? 'bg-teal-600 text-white' :
                  complete ? 'bg-teal-50 text-teal-700 cursor-pointer' :
                  'bg-gray-100 text-gray-400 cursor-default'
                }`}
              >
                <Icon size={12} />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-32">

        {/* ── Step 1: Business Info ────────────────────────────────────────── */}
        {step === 1 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Tell us about your business</h1>
              <p className="text-gray-500 mt-1">This info appears on your public store page.</p>
            </div>

            <div className="card space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Business Name <span className="text-red-500">*</span></label>
                <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. BrewHouse Café" className="input" autoFocus />
                {businessName && (
                  <p className="text-xs text-gray-400 mt-1">
                    Your store URL: <span className="text-teal-600 font-medium">pilot.letloyal.com/store/{preview_slug}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Category <span className="text-red-500">*</span></label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="input">
                  <option value="">Select category…</option>
                  {MERCHANT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Tagline <span className="text-gray-400 font-normal">(optional)</span></label>
                <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. The best coffee in Riga" className="input" maxLength={200} />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Description <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell customers what makes you special…" className="input min-h-[80px] resize-none" rows={3} />
              </div>
            </div>

            <div className="card space-y-4">
              <h3 className="font-semibold text-gray-800">Contact & Social</h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <Phone size={13} className="inline mr-1" />Business Phone
                  </label>
                  <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+371 2000 0000" className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <Globe size={13} className="inline mr-1" />Website
                  </label>
                  <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://mybusiness.com" className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <Instagram size={13} className="inline mr-1" />Instagram URL
                  </label>
                  <input type="url" value={instagram} onChange={(e) => setInstagram(e.target.value)}
                    placeholder="https://instagram.com/mybusiness" className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    <Facebook size={13} className="inline mr-1" />Facebook URL
                  </label>
                  <input type="url" value={facebook} onChange={(e) => setFacebook(e.target.value)}
                    placeholder="https://facebook.com/mybusiness" className="input" />
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── Step 2: Location ─────────────────────────────────────────────── */}
        {step === 2 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Where are you located?</h1>
              <p className="text-gray-500 mt-1">Customers can find you on your store page.</p>
            </div>

            <div className="card space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Street Address</label>
                <input type="text" value={address} onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Brīvības iela 24" className="input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">City</label>
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)}
                    placeholder="Riga" className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Postal Code</label>
                  <input type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="LV-1010" className="input" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="input">
                  {['Latvia','Estonia','Lithuania','Germany','Netherlands','Sweden','Finland','Denmark','Other'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <MapPin size={13} className="inline mr-1" />Google Maps Embed URL
                  <span className="text-gray-400 font-normal ml-1">(optional)</span>
                </label>
                <input type="url" value={gmapUrl} onChange={(e) => setGmapUrl(e.target.value)}
                  placeholder="https://www.google.com/maps/embed?pb=…" className="input" />
                <p className="text-xs text-gray-400 mt-1">
                  In Google Maps: Share → Embed a map → Copy the src="" URL
                </p>
              </div>
            </div>

            {/* Opening hours */}
            <div className="card space-y-3">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Clock size={16} /> Opening Hours
              </h3>
              {DAYS.map((day) => (
                <div key={day} className="flex items-center gap-3">
                  <span className="w-8 text-xs font-medium text-gray-500">{DAY_LABELS[day]}</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!hours[day].closed}
                      onChange={(e) => setHours((h) => ({ ...h, [day]: { ...h[day], closed: !e.target.checked } }))}
                      className="h-3.5 w-3.5 rounded text-teal-600"
                    />
                    <span className="text-xs text-gray-500">Open</span>
                  </label>
                  {!hours[day].closed ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input type="time" value={hours[day].open}
                        onChange={(e) => setHours((h) => ({ ...h, [day]: { ...h[day], open: e.target.value } }))}
                        className="input py-1 px-2 text-xs flex-1" />
                      <span className="text-gray-400 text-xs">–</span>
                      <input type="time" value={hours[day].close}
                        onChange={(e) => setHours((h) => ({ ...h, [day]: { ...h[day], close: e.target.value } }))}
                        className="input py-1 px-2 text-xs flex-1" />
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400 ml-2">Closed</span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── Step 3: Branding ─────────────────────────────────────────────── */}
        {step === 3 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Brand your store</h1>
              <p className="text-gray-500 mt-1">Your logo and colours appear on loyalty cards.</p>
            </div>

            {/* Logo upload */}
            <div className="card space-y-3">
              <h3 className="font-semibold text-gray-800">Logo</h3>
              <div
                onClick={() => logoRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center gap-3 cursor-pointer hover:border-teal-400 hover:bg-teal-50 transition-all"
              >
                {logoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview} alt="Logo preview" className="w-20 h-20 object-contain rounded-xl" />
                ) : (
                  <>
                    <div className="w-14 h-14 bg-gray-100 rounded-xl flex items-center justify-center">
                      <Upload size={20} className="text-gray-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-700">Click to upload logo</p>
                      <p className="text-xs text-gray-400">PNG, JPG, WebP — max 2MB · Square recommended</p>
                    </div>
                  </>
                )}
                {uploadingLogo && <p className="text-xs text-teal-600 font-medium">Uploading…</p>}
              </div>
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
            </div>

            {/* Banner upload */}
            <div className="card space-y-3">
              <h3 className="font-semibold text-gray-800">Banner Image</h3>
              <div
                onClick={() => bannerRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-teal-400 transition-all"
                style={{ minHeight: 120 }}
              >
                {bannerPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={bannerPreview} alt="Banner preview" className="w-full h-32 object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 p-6 hover:bg-teal-50">
                    <Upload size={20} className="text-gray-400" />
                    <p className="text-sm font-medium text-gray-700">Click to upload banner</p>
                    <p className="text-xs text-gray-400">1200×400px recommended · max 5MB</p>
                  </div>
                )}
                {uploadingBanner && <p className="text-xs text-teal-600 font-medium p-2 text-center">Uploading…</p>}
              </div>
              <input ref={bannerRef} type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
            </div>

            {/* Brand colours */}
            <div className="card space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Palette size={16} /> Brand Colours
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Primary Colour</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={colorPrimary} onChange={(e) => setColorPrimary(e.target.value)}
                      className="h-10 w-16 rounded-lg border border-gray-200 cursor-pointer" />
                    <span className="text-sm font-mono text-gray-600">{colorPrimary}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Secondary Colour</label>
                  <div className="flex items-center gap-3">
                    <input type="color" value={colorSecondary} onChange={(e) => setColorSecondary(e.target.value)}
                      className="h-10 w-16 rounded-lg border border-gray-200 cursor-pointer" />
                    <span className="text-sm font-mono text-gray-600">{colorSecondary}</span>
                  </div>
                </div>
              </div>
              {/* Preview swatch */}
              <div
                className="h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                style={{ background: `linear-gradient(135deg, ${colorPrimary}, ${colorSecondary})` }}
              >
                {businessName || 'Your Store Name'}
              </div>
            </div>
          </>
        )}

        {/* ── Step 4: Review ───────────────────────────────────────────────── */}
        {step === 4 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Review & Launch 🚀</h1>
              <p className="text-gray-500 mt-1">Everything looks good? Let&apos;s go live!</p>
            </div>

            <div className="card space-y-4">
              <div className="flex items-start gap-4">
                {logoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview} alt="Logo" className="w-16 h-16 object-contain rounded-xl border border-gray-100" />
                ) : (
                  <div className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-xl"
                    style={{ background: colorPrimary }}>
                    {businessName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900">{businessName}</h2>
                  <p className="text-sm text-gray-500">{category}</p>
                  {tagline && <p className="text-sm text-teal-600 italic mt-0.5">&ldquo;{tagline}&rdquo;</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                {city    && <div className="bg-gray-50 rounded-xl p-3"><span className="text-gray-400">City</span><p className="font-medium">{city}, {country}</p></div>}
                {address && <div className="bg-gray-50 rounded-xl p-3"><span className="text-gray-400">Address</span><p className="font-medium">{address}</p></div>}
              </div>

              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full" style={{ background: colorPrimary }} />
                <div className="w-5 h-5 rounded-full" style={{ background: colorSecondary }} />
                <span className="text-sm text-gray-500">Brand colours</span>
              </div>

              <div className="bg-teal-50 rounded-xl p-4">
                <div className="flex items-center gap-2 text-teal-700 text-sm font-medium mb-1">
                  <Sparkles size={14} /> Your store URL
                </div>
                <p className="text-teal-600 font-mono text-sm">
                  pilot.letloyal.com/store/{slugify(businessName)}
                </p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-700">
              <strong>What happens next:</strong> You&apos;ll be taken to your merchant dashboard where you can create loyalty campaigns and download your first QR code.
            </div>
          </>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" /> {error}
          </div>
        )}
      </div>

      {/* Sticky bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-4 safe-bottom">
        <div className="max-w-2xl mx-auto flex gap-3">
          {step > 1 && (
            <Button variant="secondary" size="lg" onClick={() => { setError(''); setStep((s) => s - 1); }} className="flex-none">
              <ChevronLeft size={18} /> Back
            </Button>
          )}
          {step < 4 ? (
            <Button size="lg" fullWidth onClick={handleNext}>
              Next <ChevronRight size={18} />
            </Button>
          ) : (
            <Button size="lg" fullWidth loading={saving} onClick={handleSubmit}>
              🚀 Launch My Store
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
