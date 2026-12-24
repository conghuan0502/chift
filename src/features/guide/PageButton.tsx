'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { DownloadIcon } from '@/components/icons';
import { say } from '@/components/Notice';
import styles from './Guide.module.css';
import { savePdf } from './savePdf';

interface PageButtonProps {
  label: string;
  fileName: string;
  /** Makes the PDF. */
  make: () => Promise<Uint8Array<ArrayBuffer> | null>;
}

/** Downloads a page to print at real size. */
export function PageButton({ label, fileName, make }: PageButtonProps) {
  const t = useTranslations('guide');
  const [status, setStatus] = useState<'idle' | 'making' | 'failed'>('idle');

  const download = async () => {
    setStatus('making');
    try {
      const file = await make();
      if (!file) throw new Error('The page could not be made.');
      savePdf(file, fileName);
      say({ text: t('downloaded', { file: fileName }) });
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <>
      <div className={styles.sheetActions}>
        <Button onClick={download} busy={status === 'making'}>
          <DownloadIcon />
          {status === 'making' ? t('makingPage') : label}
        </Button>
      </div>
      {status === 'failed' && <p role="alert">{t('pageFailed')}</p>}
    </>
  );
}
