'use client';

import { type RefObject, useRef, useState } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';

const cardIn = (svg: SVGSVGElement) => svg.querySelector('[data-card]')?.getBoundingClientRect();

/** Puts the tools next to the card away and brings them back. The card glides to its new place and size. */
export function useToolsFold(svg: RefObject<SVGSVGElement | null>, tools: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(true);
  /** The latest, also for something that was started a while ago. */
  const isOpen = useRef(true);
  const before = useRef<DOMRect | undefined>(undefined);

  const fold = (next: boolean) => {
    if (next === isOpen.current) return;
    isOpen.current = next;
    before.current = svg.current ? cardIn(svg.current) : undefined;
    setOpen(next);
  };

  // The layout changes at once and only the drawing catches up, so nothing is laid out again on the way.
  useGSAP(
    () => {
      const from = before.current;
      before.current = undefined;
      if (!from || !svg.current) return;
      gsap.killTweensOf(svg.current);
      gsap.set(svg.current, { clearProps: 'transform,transformOrigin' });
      const to = cardIn(svg.current);
      if (!to || !canAnimate()) return;
      gsap.from(svg.current, {
        x: from.left + from.width / 2 - to.left - to.width / 2,
        y: from.top + from.height / 2 - to.top - to.height / 2,
        scale: from.width / to.width,
        transformOrigin: '50% 50%',
        duration: 0.5,
        clearProps: 'transform,transformOrigin',
      });
      if (open) gsap.from(tools.current, { x: -28, autoAlpha: 0, duration: 0.4, clearProps: 'all' });
    },
    { dependencies: [open] },
  );

  return { open, fold };
}
