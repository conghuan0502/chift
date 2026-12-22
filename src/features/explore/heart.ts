import { isOn } from '@/features/stitch/grid';
import { motifGrid } from '@/features/stitch/motifs';

const HEART = motifGrid('heart');

export const HEART_BOX = `0 0 ${HEART.cols} ${HEART.rows}`;

/** The two halves of every cross in a heart, in sewing order. */
export const HEART_LEGS = Array.from(HEART.cells, (_, index) => [index % HEART.cols, Math.floor(index / HEART.cols)])
  .filter(([col, row]) => isOn(HEART, col, row))
  .flatMap(([col, row]) => [`M${col + 0.2} ${row + 0.8}l.6 -.6`, `M${col + 0.8} ${row + 0.8}l-.6 -.6`]);
