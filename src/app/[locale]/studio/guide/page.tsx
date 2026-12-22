import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Guide } from '@/features/guide/Guide';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: 'meta' });
  return { title: t('guideTitle') };
}

export default async function GuidePage({ params }: { params: Params }) {
  setRequestLocale((await params).locale as Locale);
  return <Guide />;
}
