'use client';
import { useTransition } from 'react';
import { Globe } from 'lucide-react';

const LOCALES = [
  { code: 'en', label: 'EN', flag: '🇬🇧' },
  { code: 'lv', label: 'LV', flag: '🇱🇻' },
];

export default function LanguageSwitcher({ current = 'en' }: { current?: string }) {
  const [, startTransition] = useTransition();

  function setLocale(locale: string) {
    startTransition(() => {
      document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      window.location.reload();
    });
  }

  return (
    <div className="flex items-center gap-1 bg-gray-100 rounded-full p-1">
      <Globe size={12} className="text-gray-400 ml-1" />
      {LOCALES.map((l) => (
        <button
          key={l.code}
          onClick={() => setLocale(l.code)}
          className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
            current === l.code
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          {l.flag} {l.label}
        </button>
      ))}
    </div>
  );
}
