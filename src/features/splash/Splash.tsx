'use client';

import { useRef } from 'react';
import { InlineScript } from '@/components/InlineScript';
import { gsap, useGSAP } from '@/lib/gsap';
import { isCovered, PATIENCE, remember, SPLASH_ID, SPLASH_SCRIPT, takeOver, uncover } from './cover';
import { dealCards, stopDealing } from './dealCards';
import { heroReady } from './heroReady';
import styles from './Splash.module.css';

/** Any of these hurries to the page. */
const HURRY = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
const HURRY_SPEED = 4;

/**
 * The first thing new visitors see: squared paper under the header, on which the six cards of the
 * opening are dealt. When they take too long to load, the page simply opens without it.
 */
export function Splash() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const splash = root.current;
      const pile = document.querySelector<HTMLElement>('[data-pile]');
      const hero = pile?.closest('section');
      if (!splash || !pile || !hero || !contextSafe || !isCovered()) return;
      let isWaiting = true;
      let dealing: gsap.core.Timeline | undefined;

      const start = contextSafe((canDeal: boolean) => {
        if (!isWaiting) return;
        isWaiting = false;
        if (!isCovered()) return;
        takeOver(splash);
        // Someone who comes back to a place further down does not see the cards.
        if (canDeal && window.scrollY < 1) {
          remember();
          dealing = dealCards(splash, hero, pile);
          return;
        }
        uncover(splash);
        gsap.to(splash, { autoAlpha: 0, duration: 0.3, ease: 'none', onComplete: () => splash.removeAttribute('data-state') });
      });
      const hurry = () => {
        if (isWaiting) start(false);
        else dealing?.timeScale(HURRY_SPEED);
      };
      for (const type of HURRY) window.addEventListener(type, hurry, { passive: true });

      // Counted from the first paint, so code that arrives late does not make the wait longer.
      const patience = setTimeout(() => start(false), PATIENCE - (performance.now() - Number(splash.dataset.since ?? performance.now())));
      void heroReady(() => isWaiting).then(() => start(true));

      return () => {
        isWaiting = false;
        clearTimeout(patience);
        for (const type of HURRY) window.removeEventListener(type, hurry);
        stopDealing(hero);
      };
    },
    { scope: root },
  );

  return (
    <>
      <div ref={root} id={SPLASH_ID} className={`${styles.splash} squared`} aria-hidden suppressHydrationWarning />
      <InlineScript html={SPLASH_SCRIPT} />
    </>
  );
}
