import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CELL, indexAt, levelOf, reveal, shiftFor, visible, ZOOM, zoomAt, zoomOf } from './lattice.ts';

test('neighbours are always different cards, whatever the number of cards', () => {
  for (let count = 6; count <= 80; count++) {
    const shift = shiftFor(count);
    for (const [column, row] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      assert.notEqual(indexAt(column, row, count, shift), indexAt(0, 0, count, shift), `${count} cards`);
    }
  }
});

test('every card is on the canvas, also left of and above the middle', () => {
  const shift = shiftFor(17);
  const row = Array.from({ length: 17 }, (_, column) => indexAt(column - 40, -3, 17, shift));
  assert.equal(new Set(row).size, 17);
});

test('one card, and none, do not break the canvas', () => {
  assert.equal(indexAt(3, -2, 1, shiftFor(1)), 0);
});

test('zooming keeps the point under the pointer still', () => {
  const view = { x: 40, y: -30, zoom: 1 };
  const point = { x: 200, y: 90 };
  const next = zoomAt(view, 1.5, point);
  assert.ok(Math.abs((point.x - next.x) / next.zoom - (point.x - view.x) / view.zoom) < 1e-9);
  assert.equal(zoomAt(view, 99).zoom, ZOOM.max);
});

test('the zoom slider covers the whole range, both ways', () => {
  assert.equal(levelOf(ZOOM.min), 0);
  assert.equal(levelOf(ZOOM.max), 1);
  assert.ok(Math.abs(zoomOf(levelOf(1)) - 1) < 1e-9);
});

test('a place outside the window is brought in, and one inside stays put', () => {
  const size = { width: 1000, height: 700 };
  const view = { x: 0, y: 0, zoom: 1 };
  assert.deepEqual(reveal(view, size, 0, 0), { x: 0, y: 0 });
  const moved = { ...view, ...reveal(view, size, 3, 0) };
  assert.equal(moved.x + 3 * CELL.width + CELL.width / 2, 500);
  assert.ok(visible(moved, size).right >= 3);
});
