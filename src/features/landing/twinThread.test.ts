import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eyeOf, HANGS, STILL, threadPath } from './twinThread.ts';

const numbers = (path: string) => path.match(/-?[\d.]+/g)!.map(Number);

test('the thread goes from one needle to the other, and hangs in between', () => {
  const [x, y, middleX, middleY, endX, endY] = numbers(threadPath(STILL, STILL, HANGS));
  assert.deepEqual([x, y], [-endX, endY]);
  assert.equal(middleX, 0);
  assert.ok(middleY > y + 10);
});

test('it is pulled tight when they lean away from each other', () => {
  const [, y, , middleY] = numbers(threadPath({ rotation: -4, yPercent: 0 }, { rotation: 4, yPercent: 0 }, HANGS));
  assert.equal(middleY, y);
});

test('its ends stay in the needles of heroes who jump and lean', () => {
  const [first, second] = [{ rotation: 2, yPercent: -4 }, { rotation: -1, yPercent: 0 }];
  const [x, y, , , endX, endY] = numbers(threadPath(first, second, HANGS));
  for (const [drawn, eye] of [[[x, y], eyeOf(1, first)], [[endX, endY], eyeOf(-1, second)]]) drawn.forEach((value, i) => assert.ok(Math.abs(value - eye[i]) < 0.01));
});

test('there is no thread before it is pulled', () => {
  assert.equal(threadPath(STILL, STILL, { pulled: 0, slack: 0, sway: 0 }), '');
});
