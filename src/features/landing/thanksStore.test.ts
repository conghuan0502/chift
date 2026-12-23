import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

/** The store reads its settings once, so each way of keeping thanks needs its own copy of it. */
const load = (copy: string): Promise<typeof import('./thanksStore.ts')> => import(`./thanksStore.ts?${copy}`);

async function countsADeviceOnce({ addThanks, countThanks, hasThanked }: typeof import('./thanksStore.ts')) {
  assert.equal(await countThanks(), 0);
  const device = await addThanks();
  assert.equal(await countThanks(), 1);
  assert.equal(await hasThanked(device), true);
  assert.equal(await hasThanked('00000000-0000-0000-0000-000000000000'), false);
  assert.equal(await hasThanked('../nonsense'), false);
}

test('keeps thanks on disk without a database', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'thanks-'));
  delete process.env.KV_REST_API_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  process.env.THANKS_DIR = folder;
  try {
    await countsADeviceOnce(await load('disk'));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('keeps thanks in Redis when one is connected', async (t) => {
  process.env.KV_REST_API_URL = 'https://redis.test';
  process.env.KV_REST_API_TOKEN = 'test-token';
  const kept = new Set<string>();
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://redis.test');
    assert.deepEqual(init.headers, { Authorization: 'Bearer test-token' });
    const [command, key, value] = JSON.parse(init.body as string) as string[];
    assert.equal(key, 'chift:thanks');
    if (command === 'SADD') kept.add(value!);
    const result = command === 'SCARD' ? kept.size : command === 'SISMEMBER' ? Number(kept.has(value!)) : 1;
    return Response.json({ result });
  });
  await countsADeviceOnce(await load('redis'));
});
