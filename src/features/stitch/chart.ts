import { isOn } from './grid.ts';
import { isRemovable, ringOf, skeletonize } from './thin.ts';
import type { Grid } from './types';

export interface Ink {
  width: number;
  height: number;
  /** 1 where a letter is drawn. */
  pixels: Uint8Array;
  /** Pixels per stitch. Width and height must be multiples of it. */
  scale: number;
}

const SOLID = 0.55;
const STRAY = 0.16;

/** Share of each stitch square that is covered by ink. */
function measureCoverage({ width, height, pixels, scale }: Ink) {
  const cols = width / scale;
  const coverage = new Float32Array(cols * (height / scale));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[y * width + x]) coverage[Math.floor(y / scale) * cols + Math.floor(x / scale)]++;
    }
  }
  return coverage.map((sum) => sum / (scale * scale));
}

/** For pixel alphabets, which already sit on a stitch grid. */
export function chartFromPixels(ink: Ink): Grid {
  const cells = Uint8Array.from(measureCoverage(ink), (c) => (c > 0.5 ? 1 : 0));
  return { cols: ink.width / ink.scale, rows: ink.height / ink.scale, cells };
}

/**
 * For drawn letters. Thick strokes come from ink coverage and hairlines from the
 * centre line. Squares that only double up a corner are then taken out again,
 * so thin strokes stay one stitch wide without breaking.
 */
export function chartFromInk(ink: Ink): Grid {
  const { width, height, pixels, scale } = ink;
  const coverage = measureCoverage(ink);
  const grid: Grid = {
    cols: width / scale,
    rows: height / scale,
    cells: Uint8Array.from(coverage, (c) => (c >= SOLID ? 1 : 0)),
  };

  const line = skeletonize(pixels, width);
  line.forEach((value, i) => {
    if (!value) return;
    const x = i % width;
    const y = (i - x) / width;
    grid.cells[Math.floor(y / scale) * grid.cols + Math.floor(x / scale)] = 1;
  });

  const candidates = [...grid.cells.keys()]
    .filter((i) => grid.cells[i] && coverage[i] < SOLID)
    .sort((a, b) => coverage[a] - coverage[b]);
  for (const i of candidates) {
    const col = i % grid.cols;
    const ring: number[] = ringOf((x, y) => isOn(grid, x, y), col, (i - col) / grid.cols);
    const neighbours = ring.reduce((sum, on) => sum + on, 0);
    const isTip = neighbours === 1;
    if (isTip ? coverage[i] < STRAY : neighbours > 1 && isRemovable(ring)) grid.cells[i] = 0;
  }
  return grid;
}
