import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  boundsOf,
  fitOnCard,
  isInside,
  keepReachable,
  keepTurnedReachable,
  resizeFromCenter,
  resizeFromCorner,
  resizeTurned,
  rotatePoint,
  snapAngle,
  snapToCenter,
  tidyAngle, otherCorners
} from './geometry.ts';

const box = { x: 10, y: 10, width: 40, height: 20 };
const card = { width: 210, height: 148 };
const limits = { min: 10, max: 100 };

test('pulling a corner keeps the opposite one in place', () => {
  assert.deepEqual(resizeFromCorner(box, { h: 1, v: 1 }, { x: 90, y: 20 }, limits), { x: 10, y: 10, width: 80, height: 40 });
  const grown = resizeFromCorner(box, { h: -1, v: -1 }, { x: -30, y: 10 }, limits);
  assert.equal(grown.x + grown.width, 50);
  assert.equal(grown.y + grown.height, 30);
});

test('size limits hold, also when a corner is pulled past its opposite', () => {
  assert.equal(resizeFromCorner(box, { h: 1, v: 1 }, { x: 900, y: 900 }, limits).width, 100);
  assert.equal(resizeFromCorner(box, { h: 1, v: 1 }, { x: -50, y: -50 }, limits).width, 10);
});

test('the slider scales around the middle', () => {
  assert.deepEqual(resizeFromCenter(box, 80), { x: -10, y: 0, width: 80, height: 40 });
});

test('boxes snap to the middle of the card, one axis at a time', () => {
  assert.deepEqual(snapToCenter({ ...box, x: 84 }, card), { x: 85, y: 10, snapX: true, snapY: false });
});

test('a box cannot be lost off the card', () => {
  assert.deepEqual(keepReachable({ ...box, x: 999, y: -999 }, card), { x: 202, y: -12 });
  assert.equal(isInside(box, card), true);
  assert.equal(isInside({ ...box, x: 180 }, card), false);
});

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test('a quarter turn swaps the sides of the box around it', () => {
  const bounds = boundsOf(box, 90);
  near(bounds.width, 20);
  near(bounds.height, 40);
  near(bounds.x, 20);
  near(bounds.y, 0);
});

test('pulling a corner of a turned box keeps the opposite one in place', () => {
  const cornerOf = (b: typeof box, angle: number) =>
    rotatePoint({ x: b.x, y: b.y }, { x: b.x + b.width / 2, y: b.y + b.height / 2 }, angle);
  const before = cornerOf(box, 30);
  const after = resizeTurned(box, 30, { h: 1, v: 1 }, { x: 80, y: 90 }, limits);
  assert.ok(after.width > box.width);
  near(cornerOf(after, 30).x, before.x);
  near(cornerOf(after, 30).y, before.y);
});

test('a turned box cannot be lost off the card', () => {
  const kept = boundsOf(keepTurnedReachable({ ...box, x: 999 }, 90, card), 90);
  near(kept.x, card.width - 8);
});

test('angles stay within half a turn and snap to eighths', () => {
  assert.deepEqual([tidyAngle(270), tidyAngle(-180), tidyAngle(-90), tidyAngle(720)], [-90, 180, -90, 0]);
  assert.deepEqual([snapAngle(43, false), snapAngle(38, false), snapAngle(-2, false), snapAngle(38, true)], [45, 38, 0, 45]);
});

test('a corner piece is mirrored to the other corners', () => {
  const card = { width: 148, height: 210 };
  assert.deepEqual(otherCorners({ x: 6, y: 8, width: 50, height: 50 }, 0, card), [
    { x: 92, y: 8, angle: 90 },
    { x: 92, y: 152, angle: 180 },
    { x: 6, y: 152, angle: -90 },
  ]);
});

test('a leaning corner piece leans the other way when mirrored', () => {
  const places = otherCorners({ x: 6, y: 8, width: 50, height: 50 }, 10, { width: 148, height: 210 });
  assert.deepEqual(places.map((p) => p.angle), [80, -170, -100]);
});

test('a corner piece in the middle has no other corners', () => {
  assert.deepEqual(otherCorners({ x: 49, y: 80, width: 50, height: 50 }, 0, { width: 148, height: 210 }), []);
});

test('a chart off the edge comes back with the same stitches, close to where it was', () => {
  const placed = fitOnCard({ cols: 30, rows: 10 }, 0, { cell: 2, middle: { x: 205, y: 60 } }, card, { smallest: 1.2, gap: 3 });
  assert.deepEqual(placed, { cell: 2, x: 147, y: 50 });
});

test('a chart that is too large gets smaller stitches, but never smaller than can be sewn', () => {
  const wide = fitOnCard({ cols: 120, rows: 10 }, 0, { cell: 2, middle: { x: 0, y: 0 } }, card, { smallest: 1.2, gap: 3 });
  assert.equal(wide.cell, 1.6);
  assert.ok(isInside({ x: wide.x, y: wide.y, width: 120 * wide.cell, height: 10 * wide.cell }, card));
  assert.equal(fitOnCard({ cols: 400, rows: 10 }, 0, { cell: 2, middle: { x: 0, y: 0 } }, card, { smallest: 1.2 }).cell, 1.2);
});

test('a turned chart fits with its corners too', () => {
  const chart = { cols: 40, rows: 20 };
  const { cell, x, y } = fitOnCard(chart, 45, { cell: 2, middle: { x: 0, y: 0 } }, card, { smallest: 1.2, gap: 3 });
  assert.ok(isInside(boundsOf({ x, y, width: chart.cols * cell, height: chart.rows * cell }, 45), card));
});
