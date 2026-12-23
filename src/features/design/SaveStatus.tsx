'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { CheckIcon } from '@/components/icons';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './SaveStatus.module.css';
import { useDesign } from './store';

/** Says whether the latest change is kept. Only bad news is read out, because everything is saved all the time. */
export function SaveStatus({ className }: { className?: string }) {
  const t = useTranslations('saveStatus');
  const status = useDesign((s) => (s.saving ? 'saving' : s.saved ? 'saved' : 'failed'));
  const root = useRef<HTMLParagraphElement>(null);
  const shown = useRef(status);

  useGSAP(
    () => {
      const isNew = shown.current !== status;
      shown.current = status;
      if (isNew && status === 'saved' && canAnimate()) {
        gsap.from('[data-check]', { drawSVG: 0, duration: 0.4, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' });
      }
    },
    { dependencies: [status], scope: root, revertOnUpdate: true },
  );

  return (
    <p ref={root} className={[styles.status, className].filter(Boolean).join(' ')} data-status={status} role={status === 'failed' ? 'alert' : undefined}>
      <span className={styles.sign} aria-hidden>
        {status === 'saved' ? <CheckIcon /> : <span className={status === 'saving' ? 'sewing' : undefined} />}
      </span>
      <span className={styles.long}>{t(status)}</span>
      <span className={styles.short}>{t(status === 'saved' ? 'savedShort' : status)}</span>
    </p>
  );
}
