'use client';

import { useRef } from 'react';
import { CheckIcon } from '@/components/icons';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Guide.module.css';

/** The hole in front of a step, and the thread that goes on to the next one once it is done. */
export function StepThread({ done }: { done: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  const was = useRef(done);

  useGSAP(
    () => {
      const isNew = done && !was.current;
      was.current = done;
      if (!isNew || !canAnimate()) return;
      gsap
        .timeline()
        .from('[data-hole]', { scale: 0.5, duration: 0.45, ease: 'back.out(2.5)', clearProps: 'all' })
        .from('[data-check]', { drawSVG: 0, duration: 0.3, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' }, 0.1)
        .from('[data-thread]', { scaleY: 0, duration: 0.55, ease: 'power2.inOut', clearProps: 'all' }, 0.2);
    },
    { dependencies: [done], scope: root, revertOnUpdate: true },
  );

  return (
    <span ref={root} className={styles.sewnStep} aria-hidden>
      <span className={styles.gap}>
        <span data-thread />
      </span>
      <span className={styles.hole} data-hole>
        <CheckIcon />
      </span>
    </span>
  );
}
