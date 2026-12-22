'use client';

import { useEffect, useMemo, useState } from 'react';
import { buildThreadPaths, type ThreadPaths } from './paths';
import { getChart, peekChart } from './rasterize';
import { planSequence, type Sequence } from './sequence';
import type { ChartSpec, Grid } from './types';

export interface Chart {
  grid: Grid;
  sequence: Sequence;
  paths: ThreadPaths;
}

const charts = new WeakMap<Grid, Chart>();

export function chartOf(grid: Grid): Chart {
  let chart = charts.get(grid);
  if (!chart) {
    const sequence = planSequence(grid);
    chart = { grid, sequence, paths: buildThreadPaths(sequence) };
    charts.set(grid, chart);
  }
  return chart;
}

/**
 * The chart for some words or a motif. Keeps showing the previous chart while the
 * next one is generated, and is null when there is nothing to stitch.
 */
export function useChart(spec: ChartSpec): Chart | null {
  const [grid, setGrid] = useState<Grid | null>(() => peekChart(spec) ?? null);
  const key = JSON.stringify(spec);

  useEffect(() => {
    let current = true;
    getChart(JSON.parse(key) as ChartSpec).then(
      (next) => current && setGrid(next),
      () => current && setGrid(null),
    );
    return () => {
      current = false;
    };
  }, [key]);

  return useMemo(() => grid && chartOf(grid), [grid]);
}
