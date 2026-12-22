'use client';

import { useTranslations } from 'next-intl';
import { StitchArt } from '@/features/stitch/StitchArt';
import { useChart } from '@/features/stitch/useChart';
import styles from './ThanksDialog.module.css';

/** The number of people who said thanks, sewn in cross stitch. It is sewn again when it changes. */
export function ThanksCount({ count }: { count: number }) {
  const t = useTranslations('maker');
  const chart = useChart({ kind: 'text', text: String(count), alphabet: 'bookshop', height: 16 });
  return (
    <>
      <div data-count className={styles.number} aria-hidden>
        {chart && (
          <svg viewBox={`0 0 ${chart.grid.cols} ${chart.grid.rows}`} style={{ aspectRatio: `${chart.grid.cols} / ${chart.grid.rows}` }}>
            <StitchArt key={count} chart={chart} color="#f7f5ee" reveal="quick" />
          </svg>
        )}
      </div>
      <p>
        <span className="visually-hidden">{count} </span>
        {t('people', { count })}
      </p>
    </>
  );
}
