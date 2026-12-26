import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBookmarkKey, isDue, wayToBookmark } from './reminder.ts';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;

test('it comes up once, then rests for a week', () => {
  assert.equal(isDue({}, NOW), true);
  assert.equal(isDue({ shownAt: NOW - 6 * DAY }, NOW), false);
  assert.equal(isDue({ shownAt: NOW - 7 * DAY }, NOW), true);
});

test('it never comes up again once it was stopped', () => {
  assert.equal(isDue({ stopped: true }, NOW), false);
  assert.equal(isDue({ stopped: true, shownAt: NOW - 400 * DAY }, NOW), false);
});

test('a clock that was put back does not silence it', () => {
  assert.equal(isDue({ shownAt: NOW + 400 * DAY }, NOW), true);
});

const wayOf = (userAgent: string, maxTouchPoints = 0) => wayToBookmark({ userAgent, maxTouchPoints });
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

test('each device gets its own way to bookmark', () => {
  assert.equal(wayOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36', 10), 'ctrl');
  assert.equal(wayOf(MAC), 'command');
  assert.equal(wayOf(MAC, 5), 'share');
  assert.equal(wayOf(`${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 5), 'share');
  assert.equal(wayOf('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36', 5), 'menu');
});

test('browsers inside other apps have no bookmarks', () => {
  assert.equal(wayOf(`${IPHONE} Mobile/22G86 Instagram 400.0.0`, 5), null);
  assert.equal(wayOf('Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36', 5), null);
});

test('only the bookmark keys of the device count', () => {
  const keys = { key: 'd', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  assert.equal(isBookmarkKey({ ...keys, ctrlKey: true }, 'ctrl'), true);
  assert.equal(isBookmarkKey({ ...keys, key: 'D', metaKey: true }, 'command'), true);
  assert.equal(isBookmarkKey({ ...keys, ctrlKey: true }, 'command'), false);
  assert.equal(isBookmarkKey({ ...keys, ctrlKey: true, shiftKey: true }, 'ctrl'), false);
  assert.equal(isBookmarkKey(keys, 'ctrl'), false);
});
