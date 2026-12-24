'use client';

import { memo, useMemo } from 'react';
import { holesPath } from './paths';
import type { Grid } from './types';

interface HolesArtProps {
  grid: Grid;
  size?: number;
  color?: string;
  /** A ring around every hole, so they can be seen on a photo or a dark card. */
  halo?: boolean;
}

/** Needle holes in stitch units. */
export const HolesArt = memo(function HolesArt({ grid, size = 0.3, color = '#1b1a1c', halo }: HolesArtProps) {
  const d = useMemo(() => holesPath(grid), [grid]);
  return (
    <g strokeLinecap="round" fill="none">
      {halo && <path d={d} stroke="#fff" strokeWidth={size * 1.9} />}
      <path d={d} stroke={color} strokeWidth={size} />
    </g>
  );
});
