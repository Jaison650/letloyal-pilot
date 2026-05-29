'use client';
import { useState, useEffect } from 'react';
import { Shield, X, ChevronDown, ChevronUp } from 'lucide-react';
import Link from 'next/link';

const CONSENT_KEY = 'll_cookie_consent';

interface ConsentPrefs {
  necessary: boolean;
  functional: boolean;
  analytics: boolean;
  timestamp: number;
}

function getConsent(): ConsentPrefs | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

function saveConsent(prefs: Omit<ConsentPrefs, 'timestamp'>) {
  const full: ConsentPrefs = { ...prefs, timestamp: Date.now() };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(full));
}

export default function CookieBanner() {
  const [visible,   setVisible]   = useState(false);
  const [expanded,  setExpanded]  = useState(false);
  const [functional, setFunctional] = useState(false);
  const [analytics,  setAnalytics]  = useState(false);

  useEffect(() => {
    const consent = getConsent();
    if (!consent) setVisible(true);
  }, []);

  function acceptAll() {
    saveConsent({ necessary: true, functional: true, analytics: true });
    setVisible(false);
  }

  function acceptSelected() {
    saveConsent({ necessary: true, functional, analytics });
    setVisible(false);
  }

  function rejectAll() {
    saveConsent({ necessary: true, functional: false, analytics: false });
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[100] md:left-auto md:max-w-md md:right-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Shield size={20} className="text-teal-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-gray-900 text-sm">Cookie Preferences</p>
            <p className="text-gray-500 text-xs mt-0.5">
              We use cookies to enhance your experience.{' '}
              <Link href="/privacy" className="text-teal-600 hover:underline">Learn more</Link>
            </p>
          </div>
          <button onClick={rejectAll} className="text-gray-400 hover:text-gray-600 shrink-0">
            <X size={16} />
          </button>
        </div>

        {/* Expandable settings */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-teal-600 font-semibold hover:underline"
        >
          Manage preferences {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>

        {expanded && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-gray-800">Necessary</p>
                <p className="text-gray-400">Required for the site to function</p>
              </div>
              <div className="w-9 h-5 bg-teal-600 rounded-full cursor-not-allowed opacity-70" />
            </div>

            {[
              { id: 'functional', label: 'Functional', desc: 'Remember your preferences', val: functional, set: setFunctional },
              { id: 'analytics',  label: 'Analytics',  desc: 'Help us improve the product', val: analytics, set: setAnalytics  },
            ].map(({ id, label, desc, val, set }) => (
              <div key={id} className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-800">{label}</p>
                  <p className="text-gray-400">{desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={val}
                  onClick={() => set(!val)}
                  className={`w-9 h-5 rounded-full transition-colors shrink-0 ${val ? 'bg-teal-600' : 'bg-gray-200'}`}
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white shadow m-[3px] transition-transform ${val ? 'translate-x-4' : ''}`} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {expanded ? (
            <button onClick={acceptSelected} className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-colors">
              Save Preferences
            </button>
          ) : (
            <button onClick={rejectAll} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition-colors">
              Decline
            </button>
          )}
          <button onClick={acceptAll} className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition-colors">
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
