import type { Grid } from './types';

/** Neighbouring crosses in one row, sewn out and back. */
export interface Run {
  row: number;
  col: number;
  length: number;
  /** Index of the first half stitch of this run. */
  start: number;
}

/** One half stitch. `over` legs cross on top of the first leg. */
export interface Leg {
  row: number;
  col: number;
  over: boolean;
}

export interface Sequence {
  runs: Run[];
  legs: Leg[];
}

type Span = Omit<Run, 'start'>;

function findSpans({ cols, rows, cells }: Grid): Span[] {
  const spans: Span[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!cells[row * cols + col]) continue;
      const from = col;
      while (col < cols && cells[row * cols + col]) col++;
      spans.push({ row, col: from, length: col - from });
    }
  }
  return spans;
}

/** Spans that touch, corners included. */
const touches = (a: Span, b: Span) =>
  Math.abs(a.row - b.row) === 1 && a.col <= b.col + b.length && b.col <= a.col + a.length;

/** Groups joined-up stitches, left to right, so a letter is finished before the next. */
function groupSpans(spans: Span[]): Span[][] {
  const left = new Set(spans);
  const groups: Span[][] = [];
  while (left.size) {
    const [first] = left;
    left.delete(first);
    const group = [first];
    for (const span of group) {
      for (const other of left) {
        if (!touches(span, other)) continue;
        left.delete(other);
        group.push(other);
      }
    }
    groups.push(group);
  }
  const minCol = (group: Span[]) => Math.min(...group.map((s) => s.col));
  return groups.sort((a, b) => minCol(a) - minCol(b));
}

/**
 * Decides the sewing order. Each run goes left to right with the first slants and
 * comes back with the second ones, then moves on to the closest run left.
 */
export function planSequence(grid: Grid): Sequence {
  const runs: Run[] = [];
  const legs: Leg[] = [];
  let at = { row: 0, col: 0 };

  for (const group of groupSpans(findSpans(grid))) {
    const left = new Set(group);
    while (left.size) {
      let next: Span | null = null;
      let best = Infinity;
      for (const span of left) {
        const distance = Math.hypot(span.row - at.row, span.col - at.col);
        if (distance < best) [best, next] = [distance, span];
      }
      if (!next) break;
      left.delete(next);
      const { row, col, length } = next;
      runs.push({ row, col, length, start: legs.length });
      for (let i = 0; i < length; i++) legs.push({ row, col: col + i, over: false });
      for (let i = length - 1; i >= 0; i--) legs.push({ row, col: col + i, over: true });
      at = next;
    }
  }
  return { runs, legs };
}

/** Index of the run that contains a half stitch. */
export function runAt({ runs }: Sequence, leg: number): number {
  let low = 0;
  let high = runs.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (runs[mid].start <= leg) low = mid;
    else high = mid - 1;
  }
  return low;
}
