import assert from 'node:assert/strict';
import { test } from 'node:test';
import { followLink } from './followLink.ts';
import { embedOf, heightOf, isRefused, MOST_POSTS, parsePosts, POSTS, problemsOf, readLink } from './posts.ts';

test('every post can be embedded', () => {
  for (const post of POSTS) {
    assert.ok(embedOf(post).src.startsWith('https://'));
  }
});

test('finds the post in the address, whatever else is in it', () => {
  assert.equal(embedOf({ account: 'a', url: 'https://www.tiktok.com/@a/video/123?lang=en' }).src, 'https://www.tiktok.com/player/v1/123?rel=0');
  assert.equal(embedOf({ account: 'a', url: 'https://www.instagram.com/a/reel/x_-1/?igsh=1' }).src, 'https://www.instagram.com/reel/x_-1/embed/');
  assert.equal(embedOf({ account: 'a', url: 'https://www.threads.net/@a/post/Xy1/some-words' }).src, 'https://www.threads.com/@a/post/Xy1/embed');
});

test('refuses an address that is not a post', () => {
  assert.throws(() => embedOf({ account: 'a', url: 'https://www.tiktok.com/@a' }));
  assert.throws(() => embedOf({ account: 'a', url: 'https://example.com/p/abc' }));
});

test('reads the height a post reports, and nothing else', () => {
  assert.equal(heightOf('{"type":"MEASURE","details":{"height":608}}'), 608);
  assert.equal(heightOf(599), 599);
  assert.equal(heightOf('599'), 599);
  assert.equal(heightOf('{"type":"LOADING","details":{}}'), undefined);
  assert.equal(heightOf('hello'), undefined);
  assert.equal(heightOf({ height: 5 }), undefined);
  assert.equal(heightOf(null), undefined);
});

test('knows when TikTok has no video to show', () => {
  const error = (errorCode: number) => ({ type: 'onPlayerError', value: { errorCode }, 'x-tiktok-player': true });
  for (const code of [1001, 2001, 2005]) assert.ok(isRefused(error(code)));
  for (const other of [error(3001), error(3002), { type: 'onPlayerReady' }, { type: 'onError', value: 1 }, { type: 'onPlayerError' }, '[tea-sdk]ready', null, undefined, 5]) {
    assert.equal(isRefused(other), false);
  }
});

const TIKTOK = 'https://www.tiktok.com/@a.b/video/123';

test('reads links the way people paste them', () => {
  assert.deepEqual(readLink(' https://www.tiktok.com/@a.b/video/123?is_from_webapp=1&lang=vi '), { url: TIKTOK, account: 'a.b' });
  assert.deepEqual(readLink('m.tiktok.com/@a.b/video/123'), { url: TIKTOK, account: 'a.b' });
  assert.deepEqual(readLink('Look! https://www.threads.net/@c_d/post/Xy-1?xmt=2 so nice'), { url: 'https://www.threads.com/@c_d/post/Xy-1', account: 'c_d' });
  assert.deepEqual(readLink('https://www.instagram.com/p/Dg_1/?igsh=abc'), { url: 'https://www.instagram.com/p/Dg_1/', account: undefined });
  assert.deepEqual(readLink('https://www.instagram.com/some.one/reels/Dg_1/'), { url: 'https://www.instagram.com/reel/Dg_1/', account: 'some.one' });
  assert.deepEqual(readLink('https://vt.tiktok.com/ZSabc12/'), { short: 'https://vt.tiktok.com/ZSabc12/' });
});

test('takes nothing that is not a post', () => {
  for (const link of ['', 'hello', 'https://www.tiktok.com/@a', 'https://www.instagram.com/share/p/BAx1/', 'https://example.com/p/abc', 'https://tiktok.com.example.com/@a/video/1', 'https://eviltiktok.com/@a/video/1', 'https://vt.tiktok.com/']) {
    assert.equal(readLink(link), null, link);
  }
});

test('whatever can be read can also be embedded', () => {
  for (const link of [TIKTOK, 'instagram.com/tv/abc', 'instagram.com/reel/abc', 'threads.com/@a/post/b']) {
    const read = readLink(link);
    assert.ok(read && 'url' in read && embedOf({ url: read.url, account: 'a' }).src);
  }
});

test('says what is wrong with each post', () => {
  const insta = 'https://www.instagram.com/p/abc/';
  assert.deepEqual(problemsOf([{ url: TIKTOK, account: 'a.b' }, { url: insta, account: '' }, { url: `${TIKTOK}?x=1`, account: 'a.b' }, { url: 'x', account: 'a' }]), [null, 'account', 'twice', 'link']);
  assert.deepEqual(problemsOf([{ url: insta, account: '@some.one' }, { url: 'instagram.com/p/def', account: 'two words' }]), [null, 'account']);
});

test('keeps only whole lists, in their short form', () => {
  assert.deepEqual(parsePosts(POSTS), POSTS);
  assert.deepEqual(parsePosts([]), []);
  assert.deepEqual(parsePosts([{ url: `${TIKTOK}?x=1`, account: 'wrong', more: 1 }]), [{ url: TIKTOK, account: 'a.b' }]);
  for (const wrong of [null, 'x', {}, [null], [{ url: 1, account: 'a' }], [{ url: 'javascript:alert(1)', account: 'a' }], Array(MOST_POSTS + 1).fill(POSTS[0])]) {
    assert.equal(parsePosts(wrong), null);
  }
});

test('follows a short link, and never to another site', async (t) => {
  const asked: string[] = [];
  const goes: Record<string, string> = {
    'https://vt.tiktok.com/good/': 'https://www.tiktok.com/@a.b/video/123?_r=1',
    'https://vt.tiktok.com/away/': 'https://example.com/@a.b/video/123',
    'https://vt.tiktok.com/loop/': 'https://vt.tiktok.com/loop/',
  };
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    asked.push(url);
    return new Response(null, { status: 301, headers: { Location: goes[url] ?? '' } });
  });
  assert.equal(await followLink('https://vt.tiktok.com/good/'), TIKTOK);
  assert.equal(await followLink('https://vt.tiktok.com/away/'), null);
  assert.equal(await followLink('https://vt.tiktok.com/loop/'), null);
  assert.equal(await followLink('http://localhost:3000/'), null);
  assert.ok(asked.every((url) => url.startsWith('https://vt.tiktok.com/')));
});
