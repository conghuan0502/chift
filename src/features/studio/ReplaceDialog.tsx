'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { leaveWindow } from '@/components/windowMotion';
import styles from './StudioDialogs.module.css';

interface ReplaceDialogProps {
  /** Sewing has started, so there is progress to lose too. */
  inProgress: boolean;
  onReplace: () => void;
  onClose: () => void;
}

/** Asks before a ready-made card takes the place of someone's own. Closing it any other way keeps theirs. */
export function ReplaceDialog({ inProgress, onReplace, onClose }: ReplaceDialogProps) {
  const t = useTranslations('replaceDialog');
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <Dialog ref={dialog} title={t('title')} onClose={onClose}>
      <p className={styles.text}>{t(inProgress ? 'textInProgress' : 'text')}</p>
      <div className={styles.actions}>
        <Button onClick={() => leaveWindow(dialog.current)}>{t('keep')}</Button>
        <Button
          look="solid"
          onClick={() => {
            onReplace();
            leaveWindow(dialog.current);
          }}
        >
          {t('replace')}
        </Button>
      </div>
    </Dialog>
  );
}
