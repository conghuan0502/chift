import type { Grid } from './types';

/** A chart as text: its size, then one bit for each square. */
export function packGrid({ cols, rows, cells }: Grid): string {
  const bytes = new Uint8Array(Math.ceil(cells.length / 8));
  cells.forEach((cell, i) => {
    if (cell) bytes[i >> 3] |= 1 << (i & 7);
  });
  return `${cols} ${rows} ${btoa(String.fromCharCode(...bytes))}`;
}

export function unpackGrid(packed: string): Grid {
  const [cols, rows, bits] = packed.split(' ');
  const bytes = atob(bits);
  const cells = new Uint8Array(Number(cols) * Number(rows));
  for (let i = 0; i < cells.length; i++) cells[i] = (bytes.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return { cols: Number(cols), rows: Number(rows), cells };
}
