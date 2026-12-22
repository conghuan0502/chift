'use client';

import { type RefObject, useRef } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';

/** The white sheet rolls down from the bar and its links follow, top one first. Closing plays it back faster. */
export function useMenuMotion(panel: RefObject<HTMLElement | null>, open: boolean) {
  const timeline = useRef<gsap.core.Timeline>(null);

  useGSAP(
    () => {
      const links = gsap.utils.toArray<HTMLElement>(gsap.utils.selector(panel)('li'));
      timeline.current = gsap
        .timeline({ paused: true })
        .set(panel.current, { visibility: 'visible' })
        .fromTo(
          panel.current,
          { clipPath: 'inset(0% 0% 100% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.45 },
        )
        .from(
          links,
          {
            y: -14,
            opacity: 0,
            duration: 0.4,
            // The whole list takes the same time, however many links it has.
            delay: gsap.utils.distribute({ amount: 0.18, ease: 'power1.out' }),
          },
          0.06,
        );
    },
    { scope: panel },
  );

  useGSAP(
    () => {
      const menu = timeline.current;
      if (!menu) return;
      if (!canAnimate()) menu.pause(open ? menu.duration() : 0);
      else if (open) menu.timeScale(1).play();
      else menu.timeScale(1.6).reverse();
    },
    { dependencies: [open] },
  );
}
