import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeTip } from './tooltipPlace.ts';

const view = { width: 400, height: 300 };
const tip = { width: 100, height: 30 };
const box = (left: number, top: number) => ({ left, top, right: left + 40, bottom: top + 40 });

test('a tooltip sits in the middle of the side it was asked for', () => {
  assert.deepEqual(placeTip(box(180, 100), tip, view, 'bottom'), { side: 'bottom', x: 150, y: 148 });
  assert.deepEqual(placeTip(box(180, 100), tip, view, 'right'), { side: 'right', x: 228, y: 105 });
});

test('it changes sides when there is only room across', () => {
  assert.equal(placeTip(box(180, 250), tip, view, 'bottom').side, 'top');
  assert.equal(placeTip(box(350, 100), tip, view, 'right').side, 'left');
});

test('it never leaves the window', () => {
  assert.equal(placeTip(box(0, 100), tip, view, 'bottom').x, 6);
  assert.equal(placeTip(box(360, 100), tip, view, 'bottom').x, 294);
});
