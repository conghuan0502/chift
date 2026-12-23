'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { whenBack } from './fonts';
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

export interface ChartState {
  /** The previous chart stays while the next one is generated. Null when there is nothing to stitch. */
  chart: Chart | null;
  /** Failed when the letters could not be loaded. */
  status: 'loading' | 'ready' | 'failed';
  retry: () => void;
}

/** The chart for some words or a motif, and whether it is there yet. */
export function useChartState(spec: ChartSpec): ChartState {
  const key = JSON.stringify(spec);
  const [{ grid, answered, failed }, setAnswer] = useState(() => {
    const known = peekChart(spec);
    return { grid: known ?? null, answered: known === undefined ? null : key, failed: false };
  });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setAnswer((answer) => ({ ...answer, answered: null }));
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let current = true;
    let stopWaiting: (() => void) | undefined;
    getChart(JSON.parse(key) as ChartSpec).then(
      // Nothing is drawn again for a chart that was known from the start.
      (next) => current && setAnswer((now) => (now.answered === key && now.grid === next ? now : { grid: next, answered: key, failed: false })),
      () => {
        if (!current) return;
        setAnswer({ grid: null, answered: key, failed: true });
        stopWaiting = whenBack(retry);
      },
    );
    return () => {
      current = false;
      stopWaiting?.();
    };
  }, [key, attempt, retry]);

  const chart = useMemo(() => grid && chartOf(grid), [grid]);
  return { chart, status: answered !== key ? 'loading' : failed ? 'failed' : 'ready', retry };
}

/** Only the chart, for places that show nothing until it is there. */
export const useChart = (spec: ChartSpec): Chart | null => useChartState(spec).chart;
