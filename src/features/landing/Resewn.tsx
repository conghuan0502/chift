'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { isCovered, onUncovered } from '@/features/splash/cover';
import { StitchArt } from '@/features/stitch/StitchArt';
import { type ThreadCode, threadOf } from '@/features/stitch/threads';
import type { ChartSpec } from '@/features/stitch/types';
import { useChart } from '@/features/stitch/useChart';

/** Send this event to a piece to have it sewn again without a pointer. */
export const RESEW = 'resew';

/** Time for one colour to be sewn before the next can start. */
const REST_MS = 1400;

interface ResewnProps {
  spec: ChartSpec;
  /** Each touch of the pointer sews the next colour over the last one. */
  threads: [ThreadCode, ...ThreadCode[]];
  className?: string;
}

/** A decorative piece of cross stitch. Give it a size in CSS, since its chart arrives after the first render. */
export function Resewn({ spec, threads, className }: ResewnProps) {
  const chart = useChart(spec);
  const [run, setRun] = useState(0);
  // Sewn where people can see it, not behind the splash.
  const isHidden = useSyncExternalStore(onUncovered, isCovered, () => false);
  const root = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  const colorOf = (n: number) => threadOf(threads[n % threads.length]).hex;

  const sewAgain = () => {
    const now = performance.now();
    if (now - last.current < REST_MS) return;
    last.current = now;
    setRun((n) => n + 1);
  };

  useEffect(() => {
    const piece = root.current;
    piece?.addEventListener(RESEW, sewAgain);
    return () => piece?.removeEventListener(RESEW, sewAgain);
  }, []);

  return (
    <span ref={root} className={className} data-resewn onPointerEnter={sewAgain}>
      {chart && (
        <svg viewBox={`0 0 ${chart.grid.cols} ${chart.grid.rows}`} width="100%" height="100%" overflow="visible">
          {run > 0 && <StitchArt chart={chart} color={colorOf(run - 1)} />}
          <StitchArt key={run} chart={chart} color={colorOf(run)} reveal={isHidden ? 'wait' : 'quick'} />
        </svg>
      )}
    </span>
  );
}
