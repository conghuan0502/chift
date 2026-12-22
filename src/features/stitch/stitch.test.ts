import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chartFromInk, chartFromPixels } from './chart.ts';
import { countStitches, gridFromRows, trimGrid } from './grid.ts';
import { DETAILED_CHARTS } from './detailedCharts.ts';
import { isCornerMotif, MOTIF_GROUPS, MOTIF_IDS, motifGrid } from './motifs.ts';
import { buildThreadPaths, holesPath } from './paths.ts';
import { planSequence, runAt } from './sequence.ts';

const SCALE = 6;

function drawLine(cols: number, rows: number, from: [number, number], to: [number, number], thickness: number) {
  const width = cols * SCALE;
  const height = rows * SCALE;
  const pixels = new Uint8Array(width * height);
  const steps = 2000;
  for (let i = 0; i <= steps; i++) {
    const cx = from[0] + ((to[0] - from[0]) * i) / steps;
    const cy = from[1] + ((to[1] - from[1]) * i) / steps;
    for (let dy = 0; dy < thickness; dy++)
      for (let dx = 0; dx < thickness; dx++) pixels[Math.floor(cy + dy) * width + Math.floor(cx + dx)] = 1;
  }
  return { width, height, pixels, scale: SCALE };
}

const groups = (rows: string[]) => {
  const { legs } = planSequence(gridFromRows(rows));
  return legs.length;
};

test('a hairline becomes an unbroken line one stitch wide', () => {
  const grid = chartFromInk(drawLine(20, 12, [8, 60], [110, 12], 2));
  for (let col = 2; col < 18; col++) {
    let inColumn = 0;
    for (let row = 0; row < grid.rows; row++) inColumn += grid.cells[row * grid.cols + col];
    assert.ok(inColumn >= 1 && inColumn <= 2, `column ${col} has ${inColumn}`);
  }
});

test('a thick stroke keeps its weight', () => {
  const grid = chartFromInk(drawLine(12, 12, [30, 12], [30, 48], 18));
  assert.equal(grid.cells[5 * 12 + 5] + grid.cells[5 * 12 + 6] + grid.cells[5 * 12 + 7], 3);
});

test('pixel alphabets map one to one', () => {
  const pixels = new Uint8Array(12 * 6);
  for (let y = 0; y < 6; y++) for (let x = 6; x < 12; x++) pixels[y * 12 + x] = 1;
  assert.deepEqual([...chartFromPixels({ width: 12, height: 6, pixels, scale: 6 }).cells], [0, 1]);
});

test('trim removes empty edges and reports empty charts', () => {
  const grid = trimGrid(gridFromRows(['....', '.##.', '..#.', '....']));
  assert.deepEqual([grid?.cols, grid?.rows, [...(grid?.cells ?? [])]], [2, 2, [1, 1, 0, 1]]);
  assert.equal(trimGrid(gridFromRows(['...'])), null);
});

test('every cross is sewn once, with the under leg first', () => {
  for (const id of MOTIF_IDS) {
    const grid = motifGrid(id);
    const { legs } = planSequence(grid);
    assert.equal(legs.length, countStitches(grid) * 2, id);
    const under = new Set<string>();
    for (const leg of legs) {
      const key = `${leg.row}:${leg.col}`;
      if (leg.over) assert.ok(under.has(key));
      else {
        assert.ok(!under.has(key));
        under.add(key);
      }
    }
  }
  assert.equal(groups(['###']), 6);
});

test('separate letters are finished left to right', () => {
  const { runs } = planSequence(gridFromRows(['#...#', '#...#', '#...#']));
  assert.deepEqual(runs.map((r) => r.col), [0, 0, 0, 4, 4, 4]);
});

test('runs are found from a half stitch', () => {
  const sequence = planSequence(gridFromRows(['##', '#.']));
  assert.deepEqual([0, 3, 4, 5].map((leg) => runAt(sequence, leg)), [0, 0, 1, 1]);
});

test('paths grow with the sewing order', () => {
  const paths = buildThreadPaths(planSequence(gridFromRows(['##'])));
  assert.deepEqual(paths.at(0), { under: '', over: '' });
  assert.equal(paths.at(2).under.split('M').length - 1, 2);
  assert.equal(paths.at(2).over, '');
  assert.equal(paths.at(99).over.split('M').length - 1, 2);
});

test('shared needle holes are pierced once', () => {
  assert.equal(holesPath(gridFromRows(['##'])).split('M').length - 1, 6);
});

test('every shape is in one group', () => {
  assert.deepEqual(Object.values(MOTIF_GROUPS).flat().sort(), [...MOTIF_IDS].sort());
});

test('large shapes have no empty edges', () => {
  for (const id of Object.keys(DETAILED_CHARTS) as (keyof typeof DETAILED_CHARTS)[]) {
    const trimmed = trimGrid(motifGrid(id));
    assert.deepEqual([trimmed?.cols, trimmed?.rows], [motifGrid(id).cols, motifGrid(id).rows], id);
  }
});

test('corner pieces are the same over their diagonal', () => {
  for (const id of MOTIF_IDS.filter(isCornerMotif)) {
    const { cols, rows, cells } = motifGrid(id);
    assert.equal(cols, rows);
    for (let i = 0; i < cells.length; i++) assert.equal(cells[i], cells[(i % cols) * cols + Math.floor(i / cols)]);
  }
});
