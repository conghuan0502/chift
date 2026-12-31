import type { Locale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Explore } from '@/features/explore/Explore';
import { Closing } from '@/features/landing/Closing';
import { Hero } from '@/features/landing/Hero';
import { HoleSheet } from '@/features/landing/HoleSheet';
import { Ideas } from '@/features/landing/Ideas';
import { Layers } from '@/features/landing/Layers';
import { Maker } from '@/features/landing/Maker';
import { OneStitch } from '@/features/landing/OneStitch';
import { landingPosts } from '@/features/landing/postStore';
import { Questions } from '@/features/landing/Questions';
import { RiseOnScroll } from '@/features/landing/RiseOnScroll';
import { SiteFooter } from '@/features/landing/SiteFooter';
import { SiteHeader } from '@/features/landing/SiteHeader';
import { Stitchers } from '@/features/landing/Stitchers';
import { Supplies } from '@/features/landing/Supplies';
import { Twin } from '@/features/landing/Twin';
import { WordMaker } from '@/features/landing/WordMaker';
import { Shops } from '@/features/shops/Shops';
import { shownShops } from '@/features/shops/shopStore';
import { Splash } from '@/features/splash/Splash';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const [posts, { open, soon }] = await Promise.all([landingPosts(), shownShops(locale)]);
  return (
    <>
      <Splash />
      <SiteHeader />
      <RiseOnScroll>
        <Hero />
        <Layers />
        <WordMaker />
        <Ideas />
        <OneStitch />
        <Supplies />
        <HoleSheet />
        {posts.length > 0 && <Stitchers posts={posts} />}
        {open.length + soon > 0 && <Shops shops={open} soon={soon} />}
        <Explore />
        <Questions />
        <Twin />
        <Maker />
        <Closing />
      </RiseOnScroll>
      <SiteFooter />
    </>
  );
}
