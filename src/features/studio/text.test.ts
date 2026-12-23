import assert from 'node:assert/strict';
import { test } from 'node:test';
import { breakInto } from './text.ts';

test('long lines break at the space closest to the middle', () => {
  assert.equal(breakInto('Happy birthday', 2), 'Happy\nbirthday');
  assert.equal(breakInto('to the moon and back', 2), 'to the moon\nand back');
});

test('single words stay whole', () => {
  assert.equal(breakInto('Congratulations', 3), 'Congratulations');
  assert.equal(breakInto('Happy birthday', 4), 'Happy\nbirthday');
});

test('many words are shared evenly over the lines', () => {
  assert.equal(breakInto('Happy birthday dear Lan and all our friends', 4), 'Happy\nbirthday dear\nLan and all\nour friends');
  assert.equal(breakInto('one two\nthree', 1), 'one two three');
});
