'use client';

import type { RefObject } from 'react';
import { canAnimate, gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { CustomEase } from '@/lib/gsapPlugins/customEase';
import { ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';

/** Leaves the pile gently, and takes its time to arrive. */
const GLIDE = CustomEase.create('glide', '.4,0,.1,1');
const SECONDS = 1.3;
/** When a card is as good as there. The rest of the way it hardly moves, so its words need not wait for that. */
const NEARLY = SECONDS * 0.6;

/**
 * The cards wait in one pile, and are dealt out to their places when the table comes into view.
 * `onLand` gets the number of cards that have nearly arrived. They are sewn from then on, and not sooner,
 * because drawing stitches on a card that moves fast makes it stutter.
 */
export function useDealMotion(root: RefObject<HTMLElement | null>, onLand: (landed: number) => void) {
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const wall = root.current?.querySelector<HTMLElement>('[data-wall]');
        if (!wall) return;
        const cards = gsap.utils.toArray<HTMLElement>('[data-deal]');
        const angles = gsap.utils.wrap([-7, 4, -3, 6]);

        /** Puts every card on the pile, whatever size the wall has now. */
        const stack = () => {
          const table = wall.getBoundingClientRect();
          // All of them before the first card moves, or the browser works out the page again for every card.
          const places = cards.map((card) => card.parentElement!.getBoundingClientRect());
          cards.forEach((card, i) => {
            gsap.set(card, {
              x: table.left + table.width / 2 - (places[i].left + places[i].width / 2),
              y: table.top + table.height / 2 - (places[i].top + places[i].height / 2),
              rotation: angles(i),
              willChange: 'transform',
            });
          });
        };

        const deal = gsap.timeline({ paused: true });
        // The top card goes first.
        [...cards].reverse().forEach((card, i) => {
          const at = i * 0.13;
          deal
            .to(card, { x: 0, y: 0, duration: SECONDS, ease: GLIDE }, at)
            // Straightens a little sooner than it arrives, so it slides into place flat.
            .to(card, { rotation: 0, duration: SECONDS * 0.85, ease: 'sine.inOut' }, at)
            .set(card, { clearProps: 'transform,willChange' }, at + SECONDS)
            .add(() => onLand(i + 1), at + NEARLY);
        });

        const restack = () => {
          if (deal.paused() && deal.time() === 0) stack();
        };
        stack();
        ScrollTrigger.addEventListener('refresh', restack);
        ScrollTrigger.create({ trigger: wall, start: 'top 80%', once: true, onEnter: () => deal.play() });

        return () => {
          ScrollTrigger.removeEventListener('refresh', restack);
          // Motion was turned off halfway, so nothing is left to wait for.
          if (!canAnimate()) onLand(cards.length);
        };
      });
    },
    { scope: root },
  );
}
