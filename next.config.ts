import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-296a26c4474f4fa292574ea422002407.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'pub-7ce1f649059d4d5fba4a1040d433906c.r2.dev',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'media.letloyal.com',
      },
    ],
  },
  serverExternalPackages: ['mysql2', 'bcryptjs', 'nodemailer'],
  experimental: {
    serverActions: {
      allowedOrigins: ['pilot.letloyal.com', 'localhost:3000'],
    },
  },
};

export default withNextIntl(nextConfig);
