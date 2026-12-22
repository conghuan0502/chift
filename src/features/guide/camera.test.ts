import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepOnCard, middleOf, zoomAt } from './camera.ts';

const box = { x: 0, y: 0, width: 100, height: 50 };
const limits = { min: 10, max: 200 };

test('the point under the pointer stays put while zooming', () => {
  const point = { x: 25, y: 10 };
  const zoomed = zoomAt(box, 2, point, limits);
  assert.deepEqual([zoomed.width, zoomed.height], [50, 25]);
  assert.equal((point.x - zoomed.x) / zoomed.width, 0.25);
  assert.equal((point.y - zoomed.y) / zoomed.height, 0.2);
});

test('zooming stops at its limits and keeps the shape', () => {
  assert.deepEqual(zoomAt(box, 1000, middleOf(box), limits), { x: 45, y: 22.5, width: 10, height: 5 });
  assert.equal(zoomAt(box, 0.001, middleOf(box), limits).width, 200);
});

test('the middle of the view stays on the card', () => {
  assert.deepEqual(middleOf(keepOnCard({ ...box, x: 900, y: -900 }, { width: 148, height: 210 })), { x: 148, y: 0 });
});
