'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/Button';
import { Tick } from '@/components/fields';
import { DownloadIcon, PrintIcon, RetryIcon } from '@/components/icons';
import { useDesign } from '@/features/design/store';
import styles from './Guide.module.css';
import { LINE_MEASURED } from './steps';
import type { HoleSheetState } from './useHoleSheet';

interface HoleSheetStepProps extends HoleSheetState {
  /** First how to print, then how to pierce. */
  body: string[];
  onDownload: () => void;
}

/** Printing and piercing. Holes in a real card cannot be undone, so the test line is ticked off in between. */
export function HoleSheetStep({ body: [print, pierce], sheet, failed, retry, onDownload }: HoleSheetStepProps) {
  const t = useTranslations('guide');
  const measured = useDesign((s) => s.made.includes(LINE_MEASURED));
  const setMade = useDesign((s) => s.setMade);

  if (sheet && !sheet.holes.length) return <p>{t('nothing')}</p>;
  return (
    <>
      <p>{print}</p>
      {failed ? (
        <div className={styles.failed} role="alert">
          <p>{t('sheetFailed')}</p>
          <Button onClick={retry}>
            <RetryIcon />
            {t('tryAgain')}
          </Button>
        </div>
      ) : (
        <div className={styles.sheetActions}>
          <Button onClick={() => window.print()} busy={!sheet}>
            <PrintIcon />
            {t('printSheet')}
          </Button>
          <Button onClick={onDownload} busy={!sheet}>
            <DownloadIcon />
            {t('downloadSheet')}
          </Button>
        </div>
      )}
      <Tick checked={measured} onChange={(isMeasured) => setMade(LINE_MEASURED, isMeasured)}>
        {t('measured')}
      </Tick>
      <p>{pierce}</p>
    </>
  );
}
