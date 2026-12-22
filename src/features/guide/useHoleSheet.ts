'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Design } from '@/features/design/types';
import { getChart } from '@/features/stitch/rasterize';
import type { Grid } from '@/features/stitch/types';
import { type HoleSheet, planHoleSheet } from './holeSheet';

/** The sheet for a design. Null until every chart is ready, so a half-empty one is never printed. */
export function useHoleSheet(design: Design): HoleSheet | null {
  const { patterns } = design;
  const [charts, setCharts] = useState<{ patterns: Design['patterns']; grids: (Grid | null)[] } | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all(patterns.map(({ spec }) => getChart(spec))).then(
      (grids) => current && setCharts({ patterns, grids }),
      () => {},
    );
    return () => {
      current = false;
    };
  }, [patterns]);

  return useMemo(() => (charts?.patterns === patterns ? planHoleSheet(design, charts.grids) : null), [charts, patterns, design]);
}
