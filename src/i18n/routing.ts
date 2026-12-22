import { defineRouting } from 'next-intl/routing';

/** English keeps the plain addresses, Vietnamese lives under /vi. */
export const routing = defineRouting({
  locales: ['en', 'vi'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
});
