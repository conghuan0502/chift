import assert from 'node:assert/strict';
import { test } from 'node:test';
import { breakInMiddle } from './text.ts';

test('long lines break at the space closest to the middle', () => {
  assert.equal(breakInMiddle('Happy birthday'), 'Happy\nbirthday');
  assert.equal(breakInMiddle('to the moon and back'), 'to the moon\nand back');
});

test('single words and existing breaks are left alone', () => {
  assert.equal(breakInMiddle('Congratulations'), 'Congratulations');
  assert.equal(breakInMiddle('one two\nthree'), 'one two\nthree');
});
