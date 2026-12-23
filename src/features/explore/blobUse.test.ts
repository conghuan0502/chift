import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import sharp from 'sharp';
import { calls, failing, kept } from './fakeBlob.ts';

// Resolves imports the way Next.js does, and puts a store in memory in place of Vercel Blob.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@vercel/blob') return next(new URL('./fakeBlob.ts', import.meta.url).href, context);
    if (specifier === 'next/cache') return next('next/cache.js', context);
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = (target.startsWith('.') || target.startsWith('file:')) && !context.parentURL?.includes('/node_modules/');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

process.env.BLOB_READ_WRITE_TOKEN = 'test-token';
process.env.KV_REST_API_URL = 'https://redis.test';
process.env.KV_REST_API_TOKEN = 'test-token';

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

const { exploreCards } = await import('./cachedCards.ts');
const { MOST_A_DAY } = await import('./shareLimit.ts');
const { GET } = await import('../../app/api/cards/[id]/route.ts');
const { POST } = await import('../../app/api/cards/route.ts');

const ONE = '00000000-0000-4000-8000-000000000001';
const TWO = '00000000-0000-4000-8000-000000000002';
const UNKNOWN = '00000000-0000-4000-8000-000000000009';
const details = (id: string) => `cards/shown/${id}/card.json`;
const bytes = (text: string) => new TextEncoder().encode(text);

function show(id: string, day: number) {
  kept.set(`cards/shown/${id}/picture.webp`, bytes('picture'));
  kept.set(details(id), bytes(JSON.stringify({ name: 'An', note: '', ratio: 1, sent: `2026-01-0${day}T00:00:00.000Z` })));
}

const getPicture = (id: string) => GET(new Request(`https://chift.test/api/cards/${id}`), { params: Promise.resolve({ id }) });
const shownIds = async () => (await exploreCards()).map(({ id }) => id);

beforeEach(() => {
  kept.clear();
  failing.clear();
  cached.clear();
  calls.length = 0;
});

test('a brief storage error is not cached', async () => {
  show(ONE, 1);
  show(TWO, 2);
  failing.add(details(ONE));
  await assert.rejects(exploreCards());
  assert.equal(cached.size, 0);

  failing.clear();
  assert.deepEqual(await shownIds(), [TWO, ONE]);
  calls.length = 0;
  assert.deepEqual(await shownIds(), [TWO, ONE]);
  assert.deepEqual(calls, [], 'the whole list is cached');
});

test('missing and broken cards are left out', async () => {
  const { listCards } = await import('./sharedCards.ts');
  show(ONE, 1);
  for (const broken of ['{ "name": "A', 'null', '{}']) {
    kept.set(details(TWO), bytes(broken));
    assert.deepEqual((await listCards('shown')).map(({ id }) => id), [ONE]);
  }
  // Listed, but gone by the time it is read.
  show(TWO, 2);
  const listing = listCards('shown');
  kept.delete(details(TWO));
  assert.deepEqual((await listing).map(({ id }) => id), [ONE]);
});

test('only pictures of approved cards are asked for', async () => {
  show(ONE, 1);
  const found = await getPicture(ONE);
  assert.equal(found.status, 200);
  assert.equal(await found.text(), 'picture');

  calls.length = 0;
  for (const id of [UNKNOWN, 'nonsense']) assert.equal((await getPicture(id)).status, 404);
  assert.deepEqual(calls, []);
});

test('takes in only so many cards a day', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-01T12:00:00Z') });
  const counts = new Map<string, number>();
  const expiring = new Set<string>();
  let redisWorks = true;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://redis.test');
    if (!redisWorks) return new Response('down', { status: 500 });
    const [command, key] = JSON.parse(init.body as string) as [string, string];
    if (command === 'EXPIRE') {
      expiring.add(key);
      return Response.json({ result: 1 });
    }
    assert.equal(command, 'INCR');
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return Response.json({ result: counts.get(key) });
  });

  const picture = await sharp({ create: { width: 4, height: 2, channels: 3, background: '#c00' } }).png().toBuffer();
  const send = async (file: Uint8Array) => {
    const form = new FormData();
    form.set('picture', new File([new Uint8Array(file)], 'card.png'));
    const body = await new Response(form).blob();
    return POST(new Request('https://chift.test/api/cards', { method: 'POST', body, headers: { 'content-length': String(body.size), 'content-type': body.type } }));
  };

  assert.equal((await send(bytes('not a picture'))).status, 400);
  assert.equal(counts.size, 0, 'a wrong file is not counted');

  for (let i = 0; i < MOST_A_DAY; i++) assert.equal((await send(picture)).status, 201);
  calls.length = 0;
  const refused = await send(picture);
  assert.equal(refused.status, 503);
  assert.deepEqual(await refused.json(), { error: 'dailyLimit' });
  assert.deepEqual(calls, [], 'the store is not touched');

  t.mock.timers.setTime(new Date('2026-01-02T00:00:00Z').getTime());
  assert.equal((await send(picture)).status, 201);
  assert.deepEqual([...expiring], [...counts.keys()]);

  redisWorks = false;
  calls.length = 0;
  await assert.rejects(send(picture));
  assert.deepEqual(calls, [], 'nothing gets in uncounted');
});
