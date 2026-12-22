import type { Grid } from './types';

export const isOn = (g: Grid, col: number, row: number) =>
  col >= 0 && row >= 0 && col < g.cols && row < g.rows && g.cells[row * g.cols + col] === 1;

export const countStitches = (g: Grid) => g.cells.reduce((sum, cell) => sum + cell, 0);

/** Crop empty rows and columns. Returns null for an empty chart. */
export function trimGrid(g: Grid): Grid | null {
  let left = g.cols, top = g.rows, right = -1, bottom = -1;
  for (let row = 0; row < g.rows; row++) {
    for (let col = 0; col < g.cols; col++) {
      if (!g.cells[row * g.cols + col]) continue;
      left = Math.min(left, col);
      right = Math.max(right, col);
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
    }
  }
  if (right < 0) return null;

  const cols = right - left + 1;
  const rows = bottom - top + 1;
  const cells = new Uint8Array(cols * rows);
  for (let row = 0; row < rows; row++) {
    const from = (row + top) * g.cols + left;
    cells.set(g.cells.subarray(from, from + cols), row * cols);
  }
  return { cols, rows, cells };
}

/** Build a chart from rows of text, where "#" is a stitch. */
export function gridFromRows(lines: string[]): Grid {
  const cols = Math.max(...lines.map((line) => line.length));
  const cells = new Uint8Array(cols * lines.length);
  lines.forEach((line, row) => {
    [...line].forEach((char, col) => {
      if (char === '#') cells[row * cols + col] = 1;
    });
  });
  return { cols, rows: lines.length, cells };
}
