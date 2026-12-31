import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/Button';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Notice } from '@/components/Notice';
import { Wordmark } from '@/components/Wordmark';
import { listCards } from '@/features/explore/sharedCards';
import { readPosts } from '@/features/landing/postStore';
import { reviewPassword } from '@/features/review/auth';
import { PostList } from '@/features/review/PostList';
import { ReviewCard } from '@/features/review/ReviewCard';
import { isSignedIn } from '@/features/review/session';
import { ShopList } from '@/features/review/ShopList';
import { type Country, countryNames } from '@/features/shops/countries';
import { readShops } from '@/features/shops/shopStore';
import { Link } from '@/i18n/navigation';
import { signOut } from './actions';
import styles from './Review.module.css';

type Params = Promise<{ locale: string }>;

const PARTS = ['waiting', 'shown', 'posts', 'shops'] as const;

/** By name, the way the language sorts them. */
function countriesByName(locale: Locale) {
  const { compare } = new Intl.Collator(locale);
  return Object.fromEntries(Object.entries(countryNames(locale)).sort(([, a], [, b]) => compare(a, b))) as Record<Country, string>;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: 'review' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function Page({ params, searchParams }: { params: Params; searchParams: Promise<{ wrong?: string; show?: string }> }) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  await connection();
  if (!reviewPassword()) notFound();
  const t = await getTranslations('review');
  const { wrong, show } = await searchParams;

  if (!(await isSignedIn())) {
    return (
      <>
        <header className={styles.header}>
          <Wordmark />
          <LanguageSwitcher />
        </header>
        <main className={styles.signIn}>
          <h1>{t('title')}</h1>
          <form method="post" action="/api/review/login">
            <input type="hidden" name="locale" value={locale} />
            <label htmlFor="password">{t('password')}</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={wrong ? true : undefined}
              aria-describedby={wrong ? 'wrong' : undefined}
            />
            {wrong && (
              <p id="wrong" role="alert">
                {t('wrong')}
              </p>
            )}
            <Button type="submit" look="solid">
              {t('signIn')}
            </Button>
          </form>
        </main>
      </>
    );
  }

  const [waiting, shown, posts, shops] = await Promise.all([listCards('waiting'), listCards('shown'), readPosts(), readShops()]);
  const lists = { waiting, shown, posts, shops };
  const part = PARTS.find((name) => name === show) ?? 'waiting';

  return (
    <>
      <header className={styles.header}>
        <Wordmark />
        <div className={styles.end}>
          <LanguageSwitcher />
          <form action={signOut}>
            <Button type="submit" look="plain">
              {t('signOut')}
            </Button>
          </form>
        </div>
      </header>
      <main className={styles.page}>
        <h1>{t('title')}</h1>
        <nav aria-label={t('parts')} className={styles.parts}>
          {PARTS.map((name) => (
            <Link key={name} href={{ pathname: '/review', query: { show: name } }} scroll={false} aria-current={name === part || undefined} className="sewn">
              {t(name)} <span>{lists[name].length}</span>
            </Link>
          ))}
        </nav>
        <p className={styles.lead}>{t(`${part}Lead`)}</p>

        {part === 'posts' ? (
          <PostList saved={posts} />
        ) : part === 'shops' ? (
          <ShopList saved={shops} countries={countriesByName(locale)} />
        ) : lists[part].length ? (
          <ul className={styles.cards}>
            {lists[part].map((card) => (
              <ReviewCard key={card.id} card={card} folder={part} />
            ))}
          </ul>
        ) : (
          <p className={styles.none}>{t(`${part}None`)}</p>
        )}
      </main>
      <Notice className={styles.notice} />
    </>
  );
}
