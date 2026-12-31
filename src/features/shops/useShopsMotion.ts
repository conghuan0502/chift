'use client';

import { type RefObject, useRef } from 'react';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { SCRUB, ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';

/** Two columns next to the title of the landing page. The same condition as in Shops.module.css. */
const TWO_COLUMNS = `${MOTION_OK} and (min-width: 1181px)`;

/**
 * Cards are put down one after the other as they are scrolled to.
 * Gives back a function that puts all of them down at once, for when they are about to move.
 */
export function useShopsMotion(root: RefObject<HTMLElement | null>) {
  const settle = useRef(() => {});
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        // What people already see stays where it is.
        const cards = gsap.utils.toArray<HTMLElement>('[data-shop-card]').filter((card) => card.getBoundingClientRect().top > window.innerHeight);
        if (!cards.length) return;
        const tilt = gsap.utils.wrap([-2.5, 2, -1.5, 3]);
        // Only see-through and not hidden, so the keyboard can still get there.
        gsap.set(cards, { y: 80, rotation: (i) => tilt(i), opacity: 0 });
        const waiting = ScrollTrigger.batch(cards, {
          start: 'clamp(top 90%)',
          once: true,
          onEnter: (items) => {
            items.forEach((card, i) => {
              // After a jump down the page, what was skipped is simply there.
              if (card.getBoundingClientRect().bottom < 0) {
                gsap.set(card, { clearProps: 'transform,opacity' });
                return;
              }
              gsap.to(card, { opacity: 1, duration: 0.35, ease: 'none', delay: i * 0.12 });
              gsap.to(card, { y: 0, rotation: 0, duration: 0.95, delay: i * 0.12, clearProps: 'transform,opacity' });
            });
          },
        });
        settle.current = () => {
          for (const trigger of waiting) trigger.kill();
          gsap.killTweensOf(cards);
          gsap.set(cards, { clearProps: 'transform,opacity' });
          settle.current = () => {};
        };
        return () => settle.current();
      });

      gsap.matchMedia().add(TWO_COLUMNS, () => {
        const right = gsap.utils.toArray<HTMLElement>('[data-shop-drift]');
        if (!right.length) return;
        // The right column is a little quicker than the page.
        gsap.fromTo(right, { y: 70 }, { y: -70, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: SCRUB } });
      });
    },
    { scope: root },
  );
  return settle;
}
