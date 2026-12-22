import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import styles from './Wordmark.module.css';

export function Wordmark() {
  const t = useTranslations('common');
  return (
    <Link href="/" className={styles.wordmark} aria-label={t('home')}>
      Chift
    </Link>
  );
}
