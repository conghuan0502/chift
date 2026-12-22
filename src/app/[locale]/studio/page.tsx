import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Studio } from '@/features/studio/Studio';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: 'meta' });
  return { title: t('studioTitle') };
}

type Query = Record<string, string | string[] | undefined>;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function StudioPage({ params, searchParams }: { params: Params; searchParams: Promise<Query> }) {
  setRequestLocale((await params).locale as Locale);
  const query = await searchParams;
  return <Studio start={{ idea: one(query.idea), words: one(query.words), alphabet: one(query.alphabet) }} />;
}
