import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SiteFooter } from '@/features/landing/SiteFooter';
import { SiteHeader } from '@/features/landing/SiteHeader';
import { ShopsPage } from '@/features/shops/ShopsPage';
import { shownShops } from '@/features/shops/shopStore';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: 'meta' });
  return { title: t('shopsTitle'), description: t('shopsDescription') };
}

export default async function Page({ params }: { params: Params }) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const { open, soon } = await shownShops(locale);
  return (
    <>
      <SiteHeader />
      <main>
        <ShopsPage shops={open} soon={soon} />
      </main>
      <SiteFooter />
    </>
  );
}
