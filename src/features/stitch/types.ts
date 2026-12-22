import type { AlphabetId } from './alphabets';
import type { MotifId } from './motifs';

/** A stitch chart: one byte per square, 1 where a cross is sewn. */
export interface Grid {
  cols: number;
  rows: number;
  cells: Uint8Array;
}

/** Everything needed to generate a chart. */
export type ChartSpec =
  | { kind: 'text'; text: string; alphabet: AlphabetId; height: number }
  | { kind: 'motif'; motif: MotifId };
