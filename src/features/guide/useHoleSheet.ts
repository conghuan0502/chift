'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Design } from '@/features/design/types';
import { whenBack } from '@/features/stitch/fonts';
import { getChart } from '@/features/stitch/rasterize';
import type { Grid } from '@/features/stitch/types';
import { type HoleSheet, planHoleSheet } from './holeSheet';

export interface HoleSheetState {
  /** Null until every chart is ready, so a half-empty one is never printed. */
  sheet: HoleSheet | null;
  failed: boolean;
  retry: () => void;
}

/** The sheet with the holes of a design. */
export function useHoleSheet(design: Design): HoleSheetState {
  const { patterns } = design;
  /** Without grids when they could not be made. */
  const [charts, setCharts] = useState<{ patterns: Design['patterns']; grids: (Grid | null)[] | null } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setCharts(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let current = true;
    let stopWaiting: (() => void) | undefined;
    Promise.all(patterns.map(({ spec }) => getChart(spec))).then(
      (grids) => current && setCharts({ patterns, grids }),
      () => {
        if (!current) return;
        setCharts({ patterns, grids: null });
        stopWaiting = whenBack(retry);
      },
    );
    return () => {
      current = false;
      stopWaiting?.();
    };
  }, [patterns, attempt, retry]);

  const answer = charts?.patterns === patterns ? charts : null;
  const sheet = useMemo(() => (answer?.grids ? planHoleSheet(design, answer.grids) : null), [answer, design]);
  return { sheet, failed: answer !== null && !answer.grids, retry };
}
