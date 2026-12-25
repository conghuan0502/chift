import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import { failing, kept } from '../explore/fakeBlob.ts';
import { POSTS } from './posts.ts';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@vercel/blob') return next(new URL('../explore/fakeBlob.ts', import.meta.url).href, context);
    return next(specifier === 'next/cache' ? 'next/cache.js' : specifier, context);
  },
});

process.env.BLOB_READ_WRITE_TOKEN = 'test-token';

// What the real unstable_cache needs from Next.js, and where it keeps what it is given.
const cached = new Map<string, unknown>();
Object.assign(globalThis, {
  AsyncLocalStorage,
  __incrementalCache: {
    generateSimpleCacheKey: async (key: string) => key,
    get: async (key: string) => (cached.has(key) ? { value: cached.get(key), isStale: false } : null),
    set: async (key: string, value: unknown) => void cached.set(key, value),
  },
});

const { landingPosts, readPosts, writePosts } = await import('./postStore.ts');
const FILE = 'landing/posts.json';
const mine = [{ url: 'https://www.instagram.com/p/abc/', account: 'me' }];

beforeEach(() => {
  kept.clear();
  failing.clear();
  cached.clear();
});

test('shows the ready-made posts until others are saved', async () => {
  assert.deepEqual(await readPosts(), POSTS);
  await writePosts(mine);
  assert.deepEqual(await readPosts(), mine);
  await writePosts([]);
  assert.deepEqual(await readPosts(), []);
});

test('the ready-made posts are not kept, so a change to them shows', async () => {
  assert.deepEqual(await landingPosts(), POSTS);
  assert.equal(cached.size, 1);
  assert.ok(!JSON.stringify([...cached.values()]).includes(POSTS[0].account));
});

test('a broken file does not break the landing page', async () => {
  kept.set(FILE, new TextEncoder().encode('{"not": "a list"'));
  assert.deepEqual(await readPosts(), POSTS);
});

test('a brief storage error is not remembered', async (t) => {
  t.mock.method(console, 'error', () => {});
  await writePosts(mine);
  failing.add(FILE);
  await assert.rejects(readPosts());
  assert.deepEqual(await landingPosts(), POSTS);
  failing.clear();
  assert.deepEqual(await landingPosts(), mine);
});
