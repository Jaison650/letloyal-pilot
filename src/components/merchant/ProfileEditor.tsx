'use client';
import { useRef, useState } from 'react';
import { Save, Globe, Phone, MapPin, Clock, CheckCircle2, ExternalLink, Upload, X } from 'lucide-react';
import type { MerchantFull } from '@/lib/merchants';
import type { OpeningHours, DayHours } from '@/types/index';

const DAYS: { key: keyof OpeningHours; label: string }[] = [
  { key: 'monday',    label: 'Monday' },
  { key: 'tuesday',   label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday',  label: 'Thursday' },
  { key: 'friday',    label: 'Friday' },
  { key: 'saturday',  label: 'Saturday' },
  { key: 'sunday',    label: 'Sunday' },
];

const defaultHours: OpeningHours = {
  monday:    { open: '09:00', close: '18:00', closed: false },
  tuesday:   { open: '09:00', close: '18:00', closed: false },
  wednesday: { open: '09:00', close: '18:00', closed: false },
  thursday:  { open: '09:00', close: '18:00', closed: false },
  friday:    { open: '09:00', close: '20:00', closed: false },
  saturday:  { open: '10:00', close: '17:00', closed: false },
  sunday:    { open: '10:00', close: '17:00', closed: true },
};

// ── Image upload helper ───────────────────────────────────────────────────────
function useImageUpload(folder: 'logos' | 'banners') {
  const [uploading,   setUploading]   = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function upload(file: File): Promise<string | null> {
    setUploading(true);
    setUploadError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || 'Upload failed');
      }
      const { url } = await res.json() as { url: string };
      return url;
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
      return null;
    } finally {
      setUploading(false);
    }
  }

  return { upload, uploading, uploadError, clearError: () => setUploadError('') };
}

// ── ImageField component ──────────────────────────────────────────────────────
interface ImageFieldProps {
  label:        string;
  hint:         string;
  value:        string;
  folder:       'logos' | 'banners';
  previewClass?: string;
  fallback?:    React.ReactNode;
  onChange:     (url: string) => void;
}

function ImageField({ label, hint, value, folder, previewClass, fallback, onChange }: ImageFieldProps) {
  const { upload, uploading, uploadError, clearError } = useImageUpload(folder);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await upload(file);
    if (url) onChange(url);
    e.target.value = '';
  }

  return (
    <div className="space-y-2">
      <label className="form-label">{label}</label>

      {value ? (
        <div className={`relative group ${previewClass}`}>
          <img src={value} alt={label} className="w-full h-full object-cover" />
          <button
            onClick={() => { onChange(''); clearError(); }}
            className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove image"
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        fallback && <div>{fallback}</div>
      )}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm font-medium text-gray-600 hover:border-teal-600 hover:text-teal-600 transition-colors disabled:opacity-60"
      >
        {uploading
          ? <span className="w-4 h-4 border-2 border-teal-300 border-t-teal-600 rounded-full animate-spin" />
          : <Upload size={14} />}
        {uploading ? 'Uploading…' : value ? 'Replace image' : 'Choose image'}
      </button>

      {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
      <p className="text-xs text-gray-400">{hint}</p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
interface ProfileEditorProps {
  merchant: MerchantFull;
}

export default function ProfileEditor({ merchant }: ProfileEditorProps) {
  const [form, setForm] = useState({
    tagline:     merchant.tagline      ?? '',
    address:     merchant.address      ?? '',
    city:        merchant.city         ?? '',
    phone_number: merchant.phone_number ?? '',
    website_url:  merchant.website_url  ?? '',
    gmap_embed_url: merchant.gmap_embed_url ?? '',
    banner_url:  merchant.banner_url   ?? '',
    logo_url:    merchant.logo_url     ?? '',
  });

  const [hours, setHours] = useState<OpeningHours>(
    merchant.opening_hours ?? defaultHours,
  );

  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  const [error,  setError]  = useState('');

  function setField(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
    setSaved(false);
  }

  function setDayHours(day: keyof OpeningHours, field: keyof DayHours, value: string | boolean) {
    setHours(h => ({
      ...h,
      [day]: h[day]
        ? { ...h[day]!, [field]: value }
        : { open: '09:00', close: '18:00', closed: false, [field]: value },
    }));
    setSaved(false);
  }

  function toggleDay(day: keyof OpeningHours) {
    setHours(h => {
      const current = h[day];
      return {
        ...h,
        [day]: current
          ? { ...current, closed: !current.closed }
          : { open: '09:00', close: '18:00', closed: false },
      };
    });
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true); setError('');
    try {
      const res = await fetch(`/api/merchants/${merchant.slug}/profile`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...form, opening_hours: hours }),
      });
      if (!res.ok) throw new Error('Failed to save');
      setSaved(true);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">

      {/* ── Brand images ── */}
      <section className="card space-y-6">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <Upload size={18} className="text-teal-600" /> Brand Images
        </h2>

        <ImageField
          label="Banner Image"
          hint="Shown at the top of your store page. Landscape works best (1200×400 recommended, max 5 MB)."
          value={form.banner_url}
          folder="banners"
          previewClass="w-full h-32 rounded-xl overflow-hidden border border-gray-200"
          onChange={url => { setField('banner_url', url); setSaved(false); }}
        />

        <ImageField
          label="Logo Image"
          hint="Square image, min 200×200px. Shown on your store page and QR kiosk (max 2 MB)."
          value={form.logo_url}
          folder="logos"
          previewClass="w-16 h-16 rounded-2xl overflow-hidden border border-gray-200"
          fallback={
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center bg-teal-50"
            >
              <span className="text-teal-600 font-bold text-2xl">
                {merchant.business_name?.charAt(0) ?? 'M'}
              </span>
            </div>
          }
          onChange={url => { setField('logo_url', url); setSaved(false); }}
        />
      </section>

      {/* ── Business details ── */}
      <section className="card space-y-4">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <MapPin size={18} className="text-teal-600" /> Business Details
        </h2>

        <div>
          <label className="form-label">Tagline</label>
          <input
            type="text"
            placeholder="Your best coffee in the city"
            value={form.tagline}
            onChange={e => setField('tagline', e.target.value)}
            className="input"
            maxLength={120}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="form-label">City</label>
            <input
              type="text"
              placeholder="Riga"
              value={form.city}
              onChange={e => setField('city', e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="form-label">Contact Phone</label>
            <div className="relative">
              <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="tel"
                placeholder="+371 12 345 678"
                value={form.phone_number}
                onChange={e => setField('phone_number', e.target.value)}
                className="input pl-9"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="form-label">Full Address</label>
          <input
            type="text"
            placeholder="12 Brīvības iela, Riga LV-1001"
            value={form.address}
            onChange={e => setField('address', e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label className="form-label">Website</label>
          <div className="relative">
            <Globe size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="url"
              placeholder="https://yourshop.com"
              value={form.website_url}
              onChange={e => setField('website_url', e.target.value)}
              className="input pl-9"
            />
          </div>
        </div>

        <div>
          <label className="form-label">Google Maps Embed URL</label>
          <div className="relative">
            <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="url"
              placeholder="https://maps.google.com/maps?q=..."
              value={form.gmap_embed_url}
              onChange={e => setField('gmap_embed_url', e.target.value)}
              className="input pl-9"
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Paste the embed link from Google Maps &ldquo;Share → Embed a map&rdquo;. Customers can tap to open directions.
          </p>
        </div>
      </section>

      {/* ── Working hours ── */}
      <section className="card space-y-4">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <Clock size={18} className="text-teal-600" /> Opening Hours
        </h2>

        <div className="space-y-2">
          {DAYS.map(({ key, label }) => {
            const dayData = hours[key];
            const isOpen  = dayData ? !dayData.closed : false;
            return (
              <div key={key} className="flex items-center gap-3">
                <button
                  onClick={() => toggleDay(key)}
                  className={`w-24 text-xs font-semibold py-1.5 rounded-lg border transition-colors shrink-0 ${
                    isOpen
                      ? 'border-teal-600 bg-teal-50 text-teal-600'
                      : 'border-gray-200 bg-gray-50 text-gray-400'
                  }`}
                >
                  {label.slice(0, 3)}
                </button>

                {isOpen && dayData ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="time"
                      value={dayData.open}
                      onChange={e => setDayHours(key, 'open', e.target.value)}
                      className="input py-1.5 text-sm flex-1"
                    />
                    <span className="text-gray-400 text-xs">–</span>
                    <input
                      type="time"
                      value={dayData.close}
                      onChange={e => setDayHours(key, 'close', e.target.value)}
                      className="input py-1.5 text-sm flex-1"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-gray-400 italic flex-1">Closed</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Save ── */}
      <div className="flex items-center gap-3 pb-6">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-8 py-3 rounded-full font-bold text-white text-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-60"
          style={{ background: merchant.brand_color_primary }}
        >
          {saving ? (
            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          ) : saved ? (
            <CheckCircle2 size={16} />
          ) : (
            <Save size={16} />
          )}
          {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
        </button>

        <a
          href={`/store/${merchant.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-teal-600 font-semibold hover:underline"
        >
          <ExternalLink size={14} /> Preview store page
        </a>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
