'use client';

import { useEffect, useState } from 'react';
import type { Design } from '@/features/design/types';
import { countStitches } from '@/features/stitch/grid';
import { getChart } from '@/features/stitch/rasterize';

/** Stitches in a whole design. Null until every chart is ready. */
export function useStitchCount({ patterns }: Design): number | null {
  const [counted, setCounted] = useState<{ patterns: Design['patterns']; total: number } | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all(patterns.map(({ spec }) => getChart(spec))).then(
      (grids) => {
        if (current) setCounted({ patterns, total: grids.reduce((sum, grid) => sum + (grid ? countStitches(grid) : 0), 0) });
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [patterns]);

  return counted?.patterns === patterns ? counted.total : null;
}
