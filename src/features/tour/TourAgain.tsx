'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';
import { IconButton } from '@/components/Button';
import { HelpIcon } from '@/components/icons';
import { dismiss } from '@/components/Notice';
import { useDesign } from '@/features/design/store';
import { isPierced } from '@/features/design/untouched';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { bringTourBack, useTourState } from './store';
import styles from './TourAgain.module.css';

/** Seconds until it asks, and how long the question stays. */
const AFTER = 1.5;
const STAYS = 6;

/** Asked once, until the page is loaded again. */
let wasAsked = false;

/** A round button in the corner that brings the tour back. Not once the holes are pierced, because the tour asks to move things. */
export function TourAgain({ className }: { className?: string }) {
  const isOver = useTourState((s) => s.status === 'over');
  const pierced = useDesign(isPierced);
  return isOver && !pierced ? <Help className={className} /> : null;
}

function Help({ className }: { className?: string }) {
  const t = useTranslations('tour');
  const id = useId();
  const question = useRef<HTMLParagraphElement>(null);

  const { contextSafe } = useGSAP(() => {
    if (wasAsked) return;
    const isMoving = canAnimate();
    gsap
      .timeline({ delay: AFTER, onStart: () => void (wasAsked = true) })
      .fromTo(question.current, { x: isMoving ? 14 : 0, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: isMoving ? 0.4 : 0.01, ease: 'back.out(1.8)' })
      .to(question.current, { x: isMoving ? 8 : 0, autoAlpha: 0, duration: isMoving ? 0.25 : 0.01, ease: 'power2.in' }, `+=${STAYS}`);
  });

  /** Makes room for the tooltip, which says what the button does. */
  const hush = contextSafe(() => {
    wasAsked = true;
    gsap.killTweensOf(question.current);
    gsap.set(question.current, { autoAlpha: 0 });
  });

  return (
    <div className={[styles.help, className].filter(Boolean).join(' ')}>
      <p ref={question} id={id} className={styles.question}>
        {t('again')}
      </p>
      <IconButton
        look="solid"
        label={t('show')}
        tipSide="left"
        aria-describedby={id}
        className={styles.button}
        onPointerEnter={hush}
        onFocus={hush}
        onClick={() => {
          // It may still say where to find this button.
          dismiss();
          bringTourBack();
          // This button goes away, so the keyboard goes on in the tour.
          requestAnimationFrame(() => document.getElementById('tour')?.focus({ preventScroll: true }));
        }}
      >
        <HelpIcon />
      </IconButton>
    </div>
  );
}
