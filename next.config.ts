import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
};

export default createNextIntlPlugin('./src/i18n/request.ts')(config);
