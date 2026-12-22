'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { downloadFile } from '@/features/studio/exportPicture';
import styles from './Guide.module.css';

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
    if (status === 'making') return;
    setStatus('making');
    try {
      const file = await make();
      if (!file) throw new Error('The page could not be made.');
      const url = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
      downloadFile(url, fileName);
      setTimeout(URL.revokeObjectURL, 10_000, url);
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <>
      <div className={styles.sheetActions}>
        <Button onClick={download} disabled={status === 'making'}>
          {status === 'making' ? t('makingPage') : label}
        </Button>
      </div>
      {status === 'failed' && <p role="alert">{t('pageFailed')}</p>}
    </>
  );
}
