import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sizedUrl, widthFor } from './imageSizes.ts';

test('a photo is never smaller than it is shown, up to the largest copy', () => {
  assert.equal(widthFor(1), 128);
  assert.equal(widthFor(256), 256);
  assert.equal(widthFor(257), 384);
  assert.equal(widthFor(5000), 1200);
});

test('only files of the site itself are resized', () => {
  assert.equal(sizedUrl('/photos/sea.webp', 256), '/_next/image?url=%2Fphotos%2Fsea.webp&w=256&q=75');
  assert.equal(sizedUrl('data:image/jpeg;base64,AA', 256), 'data:image/jpeg;base64,AA');
});
