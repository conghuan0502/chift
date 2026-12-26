import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Tooltips } from '@/components/Tooltips';
import { BookmarkReminder } from '@/features/bookmark/BookmarkReminder';
import { routing } from '@/i18n/routing';
import { PreloadSerif } from '../fonts/PreloadSerif';
import '../fonts/serif.css';
import '../globals.css';

/** Chat apps need the full address of the preview image. */
const SITE = new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'chift-hazel.vercel.app'}`);

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  const previewTitle = t('previewTitle');
  return {
    metadataBase: SITE,
    title: { default: t('title'), template: '%s | Chift' },
    description: t('description'),
    openGraph: {
      type: 'website',
      siteName: 'Chift',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      title: previewTitle,
      description: t('description'),
      // Instagram shows only the middle of it, so the words stay within the middle 600 pixels.
      // Chat apps remember a picture by its address, so raise the number when the pictures change.
      images: [{ url: `/previews/${locale}.jpg?v=2`, width: 1200, height: 630, alt: previewTitle }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export const viewport: Viewport = { themeColor: '#ffffff' };

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body>
        <PreloadSerif locale={locale} />
        <NextIntlClientProvider>
          {children}
          <BookmarkReminder />
        </NextIntlClientProvider>
        <Tooltips />
      </body>
    </html>
  );
}
