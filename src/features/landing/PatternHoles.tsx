'use client';

import { placeOf } from '@/features/design/CardArt';
import type { Pattern } from '@/features/design/types';
import { HolesArt } from '@/features/stitch/HolesArt';
import { useChart } from '@/features/stitch/useChart';

/** The needle holes of a pattern, where it is on its card. */
export function PatternHoles({ pattern, size }: { pattern: Pattern; size?: number }) {
  const chart = useChart(pattern.spec);
  return (
    chart && (
      <g transform={placeOf(pattern, chart.grid)}>
        <HolesArt grid={chart.grid} size={size} />
      </g>
    )
  );
}
