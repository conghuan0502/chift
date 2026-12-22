'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';
import { Button } from '@/components/Button';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Guide.module.css';
import type { GuideStep } from './steps';

interface StepBarProps {
  steps: GuideStep[];
  index: number;
  /** False while there is still something to do here, so the next step does not ask for attention yet. */
  ready: boolean;
  onStep: (index: number) => void;
  /** Takes the place of the next step at the end. */
  ending: ReactNode;
}

/** Always in reach below the steps. */
export function StepBar({ steps, index, ready, onStep, ending }: StepBarProps) {
  const t = useTranslations('guide');
  const bar = useRef<HTMLSpanElement>(null);
  const forward = useRef<HTMLButtonElement>(null);
  const next = steps[index + 1];
  const progress = (index + 1) / steps.length;
  const initial = useRef(progress);

  useGSAP(() => {
    gsap.to(bar.current, { scaleX: progress, duration: canAnimate() ? 0.6 : 0, overwrite: true });
  }, [progress]);

  // Says "now you can go on" when the last stitch of a word is done.
  const shown = useRef({ index, ready });
  useGSAP(() => {
    const finished = shown.current.index === index && !shown.current.ready && ready;
    shown.current = { index, ready };
    if (finished && forward.current && canAnimate()) {
      gsap.fromTo(forward.current, { scale: 0.94 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)', clearProps: 'all' });
    }
  }, [index, ready]);

  return (
    <nav className={styles.bar} aria-label={t('steps')}>
      <span className={styles.track} aria-hidden>
        <span ref={bar} style={{ transform: `scaleX(${initial.current})` }} />
      </span>
      <p role="status">
        {t('stepOf', { step: index + 1, total: steps.length })}
        <span className="visually-hidden">: {steps[index].title}</span>
      </p>
      <div>
        <Button onClick={() => onStep(index - 1)} disabled={index === 0}>
          {t('previousStep')}
        </Button>
        {next ? (
          <Button ref={forward} look={ready ? 'solid' : 'outline'} onClick={() => onStep(index + 1)}>
            <span>{t('next', { title: `${next.title[0].toLowerCase()}${next.title.slice(1)}` })}</span>
          </Button>
        ) : (
          ending
        )}
      </div>
    </nav>
  );
}
