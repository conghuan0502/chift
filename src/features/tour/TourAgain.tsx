'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/Button';
import { dismiss } from '@/components/Notice';
import { useDesign } from '@/features/design/store';
import { isPierced } from '@/features/design/untouched';
import { bringTourBack, useTourState } from './store';
import styles from './Tour.module.css';

/** Brings the tour back. Not once the holes are pierced, because it asks to move things. */
export function TourAgain() {
  const t = useTranslations('tour');
  const isOver = useTourState((s) => s.status === 'over');
  const pierced = useDesign(isPierced);
  if (!isOver || pierced) return null;
  return (
    <section className={styles.again}>
      <p>{t('again')}</p>
      <Button
        onClick={() => {
          // It may still say where to find this button.
          dismiss();
          bringTourBack();
        }}
      >
        {t('show')}
      </Button>
    </section>
  );
}
