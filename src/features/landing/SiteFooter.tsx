import { useTranslations } from 'next-intl';
import { Wordmark } from '@/components/Wordmark';
import { Link } from '@/i18n/navigation';
import { SECTIONS } from './sections';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  const t = useTranslations('nav');
  return (
    <footer className={styles.footer}>
      <Wordmark />
      <nav aria-label={t('footer')}>
        {SECTIONS.map(({ href, name }) => (
          <Link key={href} href={href}>
            {t(name)}
          </Link>
        ))}
      </nav>
      <p>{t('credits')}</p>
    </footer>
  );
}
