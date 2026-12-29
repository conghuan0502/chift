import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startCurve } from './curve.ts';

const near = (found: number, right: number, within = 0.1) => assert.ok(Math.abs(found - right) < within, `${found} is not ${right}`);

test('a straight line is as long as it looks, and halfway is in the middle', () => {
  const line = startCurve(10, 20);
  line.to(20, 20, 30, 20, 40, 20);
  near(line.length(), 30);
  const [x, y] = line.at(15);
  near(x, 25);
  near(y, 20);
});

test('two halves make a whole round that ends where it started', () => {
  const round = startCurve(0, 0);
  round.halfRound(8, 8);
  near(round.length(), Math.PI * 8);
  // Down on the right and up on the left, as a clock goes.
  near(round.at(Math.PI * 4)[0], 8);
  round.halfRound(8, -8);
  near(round.at(Math.PI * 12)[0], -8);
  round.at(round.length()).forEach((value) => near(value, 0));
  assert.equal(round.path(), 'M0 0A8 8 0 0 1 0 16A8 8 0 0 1 0 0');
});

test('it stays at its ends when asked for more', () => {
  const line = startCurve(5, 5);
  line.to(5, 10, 5, 20, 5, 30);
  assert.deepEqual(line.at(-3), [5, 5]);
  assert.deepEqual(line.at(1000), [5, 30]);
});

test('equal steps along it are equally far apart', () => {
  const line = startCurve(0, 0);
  line.to(120, 0, 120, 60, 240, 60);
  for (let at = 0; at + 10 < line.length(); at += 10) {
    const [[x, y], [nextX, nextY]] = [line.at(at), line.at(at + 10)];
    near(Math.hypot(nextX - x, nextY - y), 10);
  }
});
