'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import styles from './LanguageSwitcher.module.css';

/** Languages are named in their own words, so people can find theirs from any page. */
const NAMES = { en: 'English', vi: 'Tiếng Việt' } as const;

/** Both languages side by side, the current one underlined in stitches. The other opens the same page. */
export function LanguageSwitcher() {
  const t = useTranslations('nav');
  const current = useLocale();
  const pathname = usePathname();
  return (
    <div role="group" aria-label={t('language')} className={styles.switch}>
      {routing.locales.map((locale) => {
        const name = <span className="visually-hidden">, {NAMES[locale]}</span>;
        return locale === current ? (
          <span key={locale} lang={locale} aria-current="true" className={`${styles.language} sewn`}>
            {locale}
            {name}
          </span>
        ) : (
          <Link key={locale} href={pathname} locale={locale} lang={locale} scroll={false} data-tip={NAMES[locale]} className={`${styles.language} sewn`}>
            {locale}
            {name}
          </Link>
        );
      })}
    </div>
  );
}
