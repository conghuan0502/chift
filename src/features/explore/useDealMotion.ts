'use client';

import type { RefObject } from 'react';
import { canAnimate, gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { CustomEase } from '@/lib/gsapPlugins/customEase';
import { ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';

/** Leaves the pile gently, and takes its time to arrive. */
const GLIDE = CustomEase.create('glide', '.4,0,.1,1');
const SECONDS = 1.3;

/**
 * The cards wait in one pile, and are dealt out to their places when the table comes into view.
 * `onLand` gets the number of cards that have arrived. They are sewn after that, because
 * drawing stitches on a card that moves makes it stutter.
 */
export function useDealMotion(root: RefObject<HTMLElement | null>, onLand: (landed: number) => void) {
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const wall = root.current?.querySelector<HTMLElement>('[data-wall]');
        const button = root.current?.querySelector<HTMLElement>('[data-cta]');
        if (!wall || !button) return;
        const cards = gsap.utils.toArray<HTMLElement>('[data-deal]');
        const angles = gsap.utils.wrap([-7, 4, -3, 6]);
        const edge = button.querySelector('[data-edge]');

        /** Puts every card on the pile, whatever size the wall has now. */
        const stack = () => {
          const table = wall.getBoundingClientRect();
          cards.forEach((card, i) => {
            const place = card.parentElement!.getBoundingClientRect();
            gsap.set(card, {
              x: table.left + table.width / 2 - (place.left + place.width / 2),
              y: table.top + table.height / 2 - (place.top + place.height / 2),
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
            .add(() => onLand(i + 1), at + SECONDS);
        });
        // Then the button is sewn down, which leads the eye to it.
        gsap.set(edge, { strokeDashoffset: 1 });
        deal.to(edge, { strokeDashoffset: 0, duration: 1.3, ease: 'sine.inOut' }, SECONDS);

        const restack = () => {
          if (deal.paused() && deal.time() === 0) stack();
        };
        stack();
        ScrollTrigger.addEventListener('refresh', restack);
        ScrollTrigger.create({ trigger: wall, start: 'top 72%', once: true, onEnter: () => deal.play() });

        const seam = gsap.fromTo(edge, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'sine.inOut', paused: true, immediateRender: false });
        const resew = () => {
          if (deal.progress() === 1) seam.restart();
        };
        button.addEventListener('pointerenter', resew);
        return () => {
          ScrollTrigger.removeEventListener('refresh', restack);
          button.removeEventListener('pointerenter', resew);
          // Motion was turned off halfway, so nothing is left to wait for.
          if (!canAnimate()) onLand(cards.length);
        };
      });
    },
    { scope: root },
  );
}
