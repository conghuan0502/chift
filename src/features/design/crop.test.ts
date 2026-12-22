import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isWhole, largestFrame, maxZoom, moveFrame, resizeFrame, WHOLE, zoomFrame, zoomOf } from './crop.ts';

const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
const frame = { x: 0.2, y: 0.2, width: 0.4, height: 0.4 };

test('a shape takes as much of the photo as it can', () => {
  assert.deepEqual(largestFrame(2, 1), { x: 0.25, y: 0, width: 0.5, height: 1 });
  assert.deepEqual(largestFrame(0.5, 1), { x: 0, y: 0.25, width: 1, height: 0.5 });
});

test('a new shape stays near the part that was chosen before', () => {
  assert.equal(largestFrame(2, 1, { x: 0.8, y: 0, width: 0.2, height: 1 }).x, 0.5);
});

test('a frame cannot leave the photo', () => {
  const moved = moveFrame(frame, 5, -5);
  near(moved.x, 0.6);
  near(moved.y, 0);
});

test('zooming keeps the shape and stops at its limits', () => {
  near(zoomOf(frame), 2.5);
  assert.ok(isWhole(zoomFrame(frame, 1)));
  const closest = zoomFrame({ x: 0, y: 0, width: 1, height: 0.5 }, 999);
  near(closest.width / closest.height, 2);
  near(closest.height, 0.15);
  near(zoomOf(closest), maxZoom(closest));
});

test('an edge moves alone', () => {
  const pulled = resizeFrame(frame, { h: -1, v: 0 }, { x: 0.1, y: 0.9 }, false);
  near(pulled.x, 0.1);
  near(pulled.width, 0.5);
  assert.equal(pulled.y, 0.2);
  assert.equal(pulled.height, 0.4);
});

test('a corner can keep the shape, also at the edge of the photo', () => {
  const pulled = resizeFrame({ x: 0.2, y: 0.5, width: 0.4, height: 0.2 }, { h: 1, v: 1 }, { x: 9, y: 9 }, true);
  near(pulled.width / pulled.height, 2);
  near(pulled.x + pulled.width, 1);
  const crossed = resizeFrame(frame, { h: -1, v: -1 }, { x: 9, y: 9 }, true);
  near(crossed.width, 0.15);
  near(crossed.x + crossed.width, 0.6);
});

test('the whole photo is recognised', () => {
  assert.ok(isWhole(WHOLE));
  assert.ok(!isWhole(frame));
});
