'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { patternName } from '@/features/design/names';
import type { Problem } from './checks';
import styles from './StudioDialogs.module.css';

interface CheckDialogProps {
  problems: Problem[];
  onFix: (problem: Problem) => void;
  onClose: () => void;
}

/** Shown on the way to the guide, only when something looks wrong. */
export function CheckDialog({ problems, onFix, onClose }: CheckDialogProps) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <Dialog ref={dialog} title={t('checkDialog.title')} onClose={onClose}>
      <p className={styles.text}>{t('checkDialog.text')}</p>
      <ul className={styles.problems}>
        {problems.map((problem) => {
          const id = problem.kind === 'sample' ? 'photo' : problem.pattern.id;
          return (
            <li key={`${problem.kind}-${id}`}>
              <p>
                {problem.kind === 'sample' || problem.kind === 'noWords'
                  ? t(`checkDialog.${problem.kind}`)
                  : t(`checkDialog.${problem.kind}`, { name: patternName(problem.pattern, t) })}
              </p>
              <Button
                onClick={() => {
                  dialog.current?.close();
                  onFix(problem);
                }}
              >
                {t(problem.kind === 'sample' ? 'checkDialog.choosePhoto' : 'checkDialog.fix')}
              </Button>
            </li>
          );
        })}
      </ul>
      <div className={styles.actions}>
        <Button onClick={() => dialog.current?.close()}>{t('checkDialog.back')}</Button>
        <ButtonLink href="/studio/guide">{t('checkDialog.start')}</ButtonLink>
      </div>
    </Dialog>
  );
}
