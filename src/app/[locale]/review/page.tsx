import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import type { Locale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/Button';
import type { Folder } from '@/features/explore/cardFiles';
import type { SharedCard } from '@/features/explore/items';
import { listCards } from '@/features/explore/sharedCards';
import { reviewPassword } from '@/features/review/auth';
import { isSignedIn } from '@/features/review/session';
import { approve, remove, signOut, takeDown } from './actions';
import styles from './Review.module.css';

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale as Locale, namespace: 'review' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function Page({ params, searchParams }: { params: Params; searchParams: Promise<{ wrong?: string }> }) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  await connection();
  if (!reviewPassword()) notFound();
  const t = await getTranslations('review');

  if (!(await isSignedIn())) {
    return (
      <main className={styles.page}>
        <h1>{t('title')}</h1>
        <form className={styles.signIn} method="post" action="/api/review/login">
          <input type="hidden" name="locale" value={locale} />
          <label htmlFor="password">{t('password')}</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
          {(await searchParams).wrong && <p role="alert">{t('wrong')}</p>}
          <Button type="submit" look="solid">
            {t('signIn')}
          </Button>
        </form>
      </main>
    );
  }

  const [waiting, shown] = await Promise.all([listCards('waiting'), listCards('shown')]);
  const explore = await getTranslations('explore');

  const list = (folder: Folder, cards: SharedCard[]) => (
    <section>
      <h2>
        {t(folder)} ({cards.length})
      </h2>
      {!cards.length && <p>{t('none')}</p>}
      <ul className={styles.cards}>
        {cards.map(({ id, name, note }) => (
          <li key={id}>
            <img src={`/api/review/${folder}/${id}`} alt={note} loading="lazy" />
            <strong>{name ? explore('madeBy', { name }) : explore('madeBySomeone')}</strong>
            <p>{note}</p>
            {folder === 'waiting' ? (
              <div className={styles.actions}>
                <form action={approve.bind(null, id)}>
                  <Button type="submit" look="solid">
                    {t('approve')}
                  </Button>
                </form>
                {/* Opened first, so one stray tap cannot delete a card. */}
                <details>
                  <summary>{t('remove')}</summary>
                  <form action={remove.bind(null, id)}>
                    <Button type="submit">{t('confirmRemove')}</Button>
                  </form>
                </details>
              </div>
            ) : (
              <form action={takeDown.bind(null, id)}>
                <Button type="submit">{t('takeDown')}</Button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <h1>{t('title')}</h1>
        <form action={signOut}>
          <Button type="submit" look="plain">
            {t('signOut')}
          </Button>
        </form>
      </div>
      {list('waiting', waiting)}
      {list('shown', shown)}
    </main>
  );
}
