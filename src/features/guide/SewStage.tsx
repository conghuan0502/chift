'use client';

import { useImperativeHandle, useRef, type Ref } from 'react';
import { placeOf } from '@/features/design/CardArt';
import type { Pattern } from '@/features/design/types';
import { HolesArt } from '@/features/stitch/HolesArt';
import { legEnds } from '@/features/stitch/paths';
import { StitchArt } from '@/features/stitch/StitchArt';
import { threadOf } from '@/features/stitch/threads';
import type { Chart } from '@/features/stitch/useChart';
import { Needle } from './Needle';

/** Small enough to leave the card in view, and ringed to stand out on a photo. */
export const OPEN_HOLES = { size: 0.2, color: '#4a4244', halo: true } as const;

export interface SewStageHandle {
  /** Moves the needle and the thread behind it, without a render. */
  moveTo: (position: number) => void;
}

interface SewStageProps {
  ref: Ref<SewStageHandle>;
  pattern: Pattern;
  chart: Chart;
  count: number;
}

/** A pattern while it is being sewn: open holes, finished stitches and the needle. */
export function SewStage({ ref, pattern, chart, count }: SewStageProps) {
  const thread = useRef<SVGLineElement>(null);
  const needle = useRef<SVGGElement>(null);
  const { legs } = chart.sequence;
  const { hex } = threadOf(pattern.thread);

  const poseAt = (position: number) => {
    const done = position >= legs.length;
    const ends = legEnds(legs[Math.min(Math.floor(position), legs.length - 1)]);
    const t = done ? 1 : position % 1;
    return { ...ends, x: ends.x1 + (ends.x2 - ends.x1) * t, y: ends.y1 + (ends.y2 - ends.y1) * t };
  };

  useImperativeHandle(ref, () => ({
    moveTo(position) {
      const { x1, y1, x, y } = poseAt(position);
      const line = thread.current;
      line?.setAttribute('x1', String(x1));
      line?.setAttribute('y1', String(y1));
      line?.setAttribute('x2', String(x));
      line?.setAttribute('y2', String(y));
      needle.current?.setAttribute('transform', `translate(${x} ${y}) rotate(38)`);
    },
  }));

  const pose = poseAt(count);
  const finished = count >= legs.length;
  return (
    <g transform={placeOf(pattern, chart.grid)}>
      <HolesArt grid={chart.grid} {...OPEN_HOLES} />
      <StitchArt chart={chart} color={hex} progress={count} />
      {!finished && (
        <>
          <line ref={thread} x1={pose.x1} y1={pose.y1} x2={pose.x} y2={pose.y} stroke={hex} strokeWidth="0.33" strokeLinecap="round" />
          <g ref={needle} transform={`translate(${pose.x} ${pose.y}) rotate(38)`}>
            <Needle />
          </g>
        </>
      )}
    </g>
  );
}
