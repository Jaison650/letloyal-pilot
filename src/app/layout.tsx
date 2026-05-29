import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import CookieBanner from '@/components/ui/CookieBanner';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default:  'LetLoyal — Local Loyalty Rewards',
    template: '%s | LetLoyal',
  },
  description:
    'Earn rewards at your favourite local shops with LetLoyal. No app download needed — scan, earn, redeem.',
  keywords:  ['loyalty', 'rewards', 'QR', 'local', 'Latvia', 'points', 'stamps'],
  authors:   [{ name: 'LetLoyal' }],
  creator:   'LetLoyal',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'https://pilot.letloyal.com',
  ),
  openGraph: {
    type:        'website',
    siteName:    'LetLoyal',
    title:       'LetLoyal — Local Loyalty Rewards',
    description: 'Earn rewards at your favourite local shops.',
    images:      ['/icons/og-image.png'],
  },
  twitter: {
    card:  'summary_large_image',
    title: 'LetLoyal — Local Loyalty Rewards',
  },
  manifest:    '/manifest.json',
  appleWebApp: {
    capable:          true,
    statusBarStyle:   'default',
    title:            'LetLoyal',
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor:          '#0d9488',
  width:               'device-width',
  initialScale:        1,
  maximumScale:        1,
  userScalable:        false,
  viewportFit:         'cover',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale   = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <head>
        <link rel="icon" href="/icons/favicon.ico" sizes="any" />
        <link rel="icon" href="/icons/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body>
        <NextIntlClientProvider messages={messages} locale={locale}>
          {children}
          <CookieBanner />
        </NextIntlClientProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js').catch(() => {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
