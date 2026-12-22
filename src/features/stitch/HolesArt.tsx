'use client';

import { memo, useMemo } from 'react';
import { holesPath } from './paths';
import type { Grid } from './types';

interface HolesArtProps {
  grid: Grid;
  size?: number;
  color?: string;
}

/** Needle holes in stitch units. */
export const HolesArt = memo(function HolesArt({ grid, size = 0.3, color = '#1b1a1c' }: HolesArtProps) {
  const d = useMemo(() => holesPath(grid), [grid]);
  return <path d={d} stroke={color} strokeWidth={size} strokeLinecap="round" fill="none" />;
});
