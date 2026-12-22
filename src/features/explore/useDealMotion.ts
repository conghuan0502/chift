'use client';

import type { RefObject } from 'react';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';

/** The cards wait in one pile, and are dealt out to their places when the table comes into view. */
export function useDealMotion(root: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const wall = root.current?.querySelector<HTMLElement>('[data-wall]');
        if (!wall) return;
        const cards = gsap.utils.toArray<HTMLElement>('[data-deal]');
        const angles = gsap.utils.wrap([-9, 5, -3, 8]);
        // Measured when the deal starts, so a resize before that does no harm.
        const toPile = (card: Element) => {
          const place = card.parentElement!.getBoundingClientRect();
          const table = wall.getBoundingClientRect();
          return {
            x: table.left + table.width / 2 - (place.left + place.width / 2),
            y: table.top + table.height / 2 - (place.top + place.height / 2),
          };
        };
        gsap
          .timeline({ scrollTrigger: { trigger: wall, start: 'top 72%', invalidateOnRefresh: true } })
          .from(cards, {
            x: (_, card) => toPile(card).x,
            y: (_, card) => toPile(card).y,
            rotation: (index) => angles(index),
            scale: 0.92,
            duration: 1.15,
            ease: 'back.out(1.15)',
            // The top card goes first.
            stagger: { each: 0.11, from: 'end' },
            clearProps: 'transform',
          })
          .from('[data-title]', { opacity: 0, y: 8, duration: 0.45, stagger: 0.08, clearProps: 'opacity,transform' }, '-=0.5');
      });
    },
    { scope: root },
  );
}
