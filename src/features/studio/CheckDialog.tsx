'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { CheckIcon } from '@/components/icons';
import { leaveWindow } from '@/components/windowMotion';
import { patternName } from '@/features/design/names';
import type { Problem } from './checks';
import { useFeedback } from './feedback';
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
  const { putBack } = useFeedback();
  /** Pieces that were put back on the card from here. */
  const [fixed, setFixed] = useState<string[]>([]);

  const fix = async (problem: Problem) => {
    // The one thing that needs no choice is done on the spot.
    if (problem.kind === 'offCard') {
      if (await putBack(problem.pattern)) {
        setFixed((ids) => [...ids, problem.pattern.id]);
        return;
      }
    }
    // The page behind can only take the focus once this window is gone.
    leaveWindow(dialog.current, () => onFix(problem));
  };

  return (
    <Dialog ref={dialog} title={t('checkDialog.title')} onClose={onClose}>
      <p className={styles.text}>{t('checkDialog.text')}</p>
      <ul className={styles.problems}>
        {problems.map((problem) => {
          const id = problem.kind === 'sample' ? 'photo' : problem.pattern.id;
          if (problem.kind === 'offCard' && fixed.includes(id)) {
            return (
              <li key={`${problem.kind}-${id}`} className={styles.fixed}>
                <p role="status">{t('checkDialog.fixed', { name: patternName(problem.pattern, t) })}</p>
                <CheckIcon />
              </li>
            );
          }
          return (
            <li key={`${problem.kind}-${id}`}>
              <p>
                {problem.kind === 'sample' || problem.kind === 'noWords'
                  ? t(`checkDialog.${problem.kind}`)
                  : t(`checkDialog.${problem.kind}`, { name: patternName(problem.pattern, t) })}
              </p>
              <Button onClick={() => void fix(problem)}>
                {t(`checkDialog.${problem.kind === 'sample' ? 'choosePhoto' : problem.kind === 'offCard' ? 'putBack' : 'fix'}`)}
              </Button>
            </li>
          );
        })}
      </ul>
      <div className={styles.actions}>
        <Button onClick={() => leaveWindow(dialog.current)}>{t('checkDialog.back')}</Button>
        <ButtonLink href="/studio/guide">{t('checkDialog.start')}</ButtonLink>
      </div>
    </Dialog>
  );
}
