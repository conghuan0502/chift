'use client';

import type { Locale } from 'next-intl';
import { preload } from 'react-dom';

const FILES: Record<Locale, string[]> = {
  en: [new URL('./instrument-serif-latin.woff2', import.meta.url).href],
  vi: [
    new URL('./noto-serif-display-latin.woff2', import.meta.url).href,
    new URL('./noto-serif-display-vietnamese.woff2', import.meta.url).href,
  ],
};

/** Fetches the title serif early, only the one this language uses. */
export function PreloadSerif({ locale }: { locale: Locale }) {
  for (const file of FILES[locale]) preload(file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  return null;
}
