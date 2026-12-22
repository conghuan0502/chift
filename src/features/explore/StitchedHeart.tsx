'use client';

import { useRef } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { HEART_BOX, HEART_LEGS } from './heart';

/** A heart that is stitched once, when it appears. */
export function StitchedHeart({ className }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  useGSAP(
    () => {
      if (canAnimate()) gsap.from('path', { drawSVG: '0%', duration: 0.12, stagger: 0.014, ease: 'none', delay: 0.15 });
    },
    { scope: svg },
  );
  return (
    <svg ref={svg} className={className} viewBox={HEART_BOX} fill="none" stroke="var(--red)" strokeWidth="0.3" strokeLinecap="round" aria-hidden>
      {HEART_LEGS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
