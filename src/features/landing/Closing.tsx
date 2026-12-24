'use client';

import { useTranslations } from 'next-intl';
import { ButtonLink } from '@/components/Button';
import { StitchArt } from '@/features/stitch/StitchArt';
import '@/lib/gsapPlugins/scrollTrigger';
import type { ChartSpec } from '@/features/stitch/types';
import { useChart } from '@/features/stitch/useChart';
import styles from './Closing.module.css';

export function Closing() {
  const t = useTranslations();
  const chart = useChart({ kind: 'text', text: t('closing.words'), alphabet: 'ballroom', height: 30 });
  return (
    <section className={styles.section} aria-labelledby="closing-title">
      <div className={styles.words} aria-hidden>
        {chart && (
          <svg viewBox={`0 0 ${chart.grid.cols} ${chart.grid.rows}`}>
            <StitchArt chart={chart} color="#cb2030" reveal="scroll" />
          </svg>
        )}
      </div>
      <h2 data-rise id="closing-title">{t('closing.title')}</h2>
      <ButtonLink size="large" href="/studio">{t('common.designCard')}</ButtonLink>
    </section>
  );
}
