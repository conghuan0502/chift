import { isOn } from './grid.ts';
import type { Leg, Sequence } from './sequence';
import type { Grid } from './types';

const INSET = 0.1;
const round = (n: number) => Math.round(n * 100) / 100;

/** Where a half stitch starts and ends, in stitch units. */
export function legEnds({ row, col, over }: Leg) {
  const near = INSET;
  const far = 1 - INSET;
  return over
    ? { x1: col + far, y1: row + far, x2: col + near, y2: row + near }
    : { x1: col + near, y1: row + far, x2: col + far, y2: row + near };
}

export interface ThreadPaths {
  total: number;
  /** Path data for the first `count` half stitches. */
  at: (count: number) => { under: string; over: string };
}

/**
 * One path per layer keeps the DOM tiny however many stitches there are. Any point
 * in the sewing order is a prefix of those strings, which makes drawing cheap.
 */
export function buildThreadPaths({ legs }: Sequence): ThreadPaths {
  let under = '';
  let over = '';
  const ends = [{ under: 0, over: 0 }];
  for (const leg of legs) {
    const { x1, y1, x2, y2 } = legEnds(leg);
    const segment = `M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}`;
    if (leg.over) over += segment;
    else under += segment;
    ends.push({ under: under.length, over: over.length });
  }
  return {
    total: legs.length,
    at(count) {
      const end = ends[Math.max(0, Math.min(legs.length, Math.floor(count)))];
      return { under: under.slice(0, end.under), over: over.slice(0, end.over) };
    },
  };
}

/** Every needle hole once, in stitch units. */
export function holesOf(grid: Grid): { x: number; y: number }[] {
  const holes = [];
  for (let y = 0; y <= grid.rows; y++) {
    for (let x = 0; x <= grid.cols; x++) {
      const used = isOn(grid, x, y) || isOn(grid, x - 1, y) || isOn(grid, x, y - 1) || isOn(grid, x - 1, y - 1);
      if (used) holes.push({ x, y });
    }
  }
  return holes;
}

/** The holes as zero-length dots for a round-capped stroke. */
export const holesPath = (grid: Grid) => holesOf(grid).map(({ x, y }) => `M${x} ${y}h0`).join('');
