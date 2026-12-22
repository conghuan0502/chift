import type { Metadata } from 'next';
import { connection } from 'next/server';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ExplorePage } from '@/features/explore/ExplorePage';
import { listSharedCards } from '@/features/explore/sharedCards';
import { SiteHeader } from '@/features/landing/SiteHeader';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: 'meta' });
  return { title: t('exploreTitle') };
}

export default async function Page({ params }: { params: Params }) {
  setRequestLocale((await params).locale as Locale);
  // New cards appear without building the site again.
  await connection();
  return <ExplorePage header={<SiteHeader />} shared={await listSharedCards()} />;
}
