'use client';

import { memo, useRef } from 'react';
import { shade } from '@/lib/color';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import type { Chart } from './useChart';

export interface StitchArtProps {
  chart: Chart;
  color: string;
  /** Half stitches to show. Everything when left out. */
  progress?: number;
  /** Sew the design in when it first appears: on load, when scrolled to, or fast as an answer to the pointer. "wait" keeps it empty until it is changed to one of those. */
  reveal?: 'load' | 'scroll' | 'quick' | 'wait';
}

/** Seconds between two looks of a design that is being sewn. More often costs a lot on a phone, and nobody sees it. */
const PACE = 1 / 30;

/** Thread drawn in stitch units. Wrap it in a scaled group to place it. */
export const StitchArt = memo(function StitchArt({ chart, color, progress, reveal }: StitchArtProps) {
  const root = useRef<SVGGElement>(null);
  const { paths } = chart;
  const { under, over } = paths.at(progress ?? paths.total);

  // Read by the animation, which can outlive the chart it started with.
  const latest = useRef(paths);
  latest.current = paths;
  /** The chart being sewn in, or false once it was edited. */
  const revealing = useRef<typeof paths | false | null>(null);

  useGSAP(
    () => {
      const group = root.current;
      if (!group || !reveal || !canAnimate()) return;
      // Sewn in once. Edits after that show up straight away.
      if (revealing.current === false) return;
      if (revealing.current && revealing.current !== paths) {
        revealing.current = false;
        return;
      }
      revealing.current = paths;

      const underPaths = group.querySelectorAll('[data-leg="under"]');
      const overPaths = group.querySelectorAll('[data-leg="over"]');
      let drawn = -1;
      const draw = (count: number) => {
        const whole = Math.floor(count);
        if (whole === drawn) return;
        drawn = whole;
        const d = latest.current.at(count);
        underPaths.forEach((path) => path.setAttribute('d', d.under));
        overPaths.forEach((path) => path.setAttribute('d', d.over));
      };
      const sewn = { count: 0 };
      let next = 0;
      draw(0);
      if (reveal === 'wait') return () => draw(Infinity);
      // Finished at once when it leaves the screen, so it does not slow down what comes after it.
      const watcher = new IntersectionObserver((entries) => {
        if (!entries.at(-1)?.isIntersecting) sewing.progress(1);
      });
      const sewing = gsap.to(sewn, {
        count: paths.total,
        duration: reveal === 'quick' ? gsap.utils.clamp(0.4, 1.3, paths.total / 500) : gsap.utils.clamp(0.5, 3.2, paths.total / 260),
        delay: reveal === 'load' ? 0.1 : 0,
        ease: 'none',
        onStart: () => group.ownerSVGElement && watcher.observe(group.ownerSVGElement),
        onComplete: () => watcher.disconnect(),
        onUpdate: () => {
          const { time } = gsap.ticker;
          if (time < next && sewn.count < paths.total) return;
          next = time + PACE;
          draw(sewn.count);
        },
        scrollTrigger: reveal === 'scroll' ? { trigger: group.ownerSVGElement, start: 'top 78%' } : undefined,
      });
      return () => {
        watcher.disconnect();
        draw(Infinity);
      };
    },
    { dependencies: [reveal, paths], revertOnUpdate: true },
  );

  const dark = shade(color, -0.28);
  const light = shade(color, 0.3);
  return (
    <g ref={root} fill="none" strokeLinecap="round">
      <g transform="translate(0.05 0.1)" stroke="#000" strokeOpacity="0.2" strokeWidth="0.44">
        <path data-leg="under" d={under} />
        <path data-leg="over" d={over} />
      </g>
      <path data-leg="under" d={under} stroke={dark} strokeWidth="0.42" />
      <path data-leg="under" d={under} stroke={color} strokeWidth="0.32" />
      <path data-leg="over" d={over} stroke={dark} strokeWidth="0.42" />
      <path data-leg="over" d={over} stroke={color} strokeWidth="0.33" />
      <path data-leg="over" d={over} stroke={light} strokeWidth="0.07" transform="translate(0.03 -0.05)" />
    </g>
  );
});
