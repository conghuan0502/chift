'use client';

import { useRef, useState } from 'react';
import { StitchArt } from '@/features/stitch/StitchArt';
import { type ThreadCode, threadOf } from '@/features/stitch/threads';
import type { ChartSpec } from '@/features/stitch/types';
import { useChart } from '@/features/stitch/useChart';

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
  const last = useRef(0);
  const colorOf = (n: number) => threadOf(threads[n % threads.length]).hex;

  const sewAgain = () => {
    const now = performance.now();
    if (now - last.current < REST_MS) return;
    last.current = now;
    setRun((n) => n + 1);
  };

  return (
    <span className={className} data-resewn onPointerEnter={sewAgain}>
      {chart && (
        <svg viewBox={`0 0 ${chart.grid.cols} ${chart.grid.rows}`} width="100%" height="100%" overflow="visible">
          {run > 0 && <StitchArt chart={chart} color={colorOf(run - 1)} />}
          <StitchArt key={run} chart={chart} color={colorOf(run)} reveal="quick" />
        </svg>
      )}
    </span>
  );
}
