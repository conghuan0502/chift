'use client';

import { useTranslations } from 'next-intl';
import styles from './SoonCard.module.css';

/** The place of a shop that is not here yet: a card that is only drawn on the cloth. Its name is for the owner, on the review page. */
export function SoonCard({ name }: { name?: string }) {
  const t = useTranslations('shops');
  return (
    <div data-shop-card className={styles.card}>
      <div className={styles.pattern} aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <p className={styles.soon}>{t('soon')}</p>
      {name && <p>{name}</p>}
    </div>
  );
}
