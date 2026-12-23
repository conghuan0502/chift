import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { type BlobClient, blobFiles, type CardFiles, diskFiles } from './cardFiles.ts';

/** A store that keeps blobs in memory, two to a page so that paging is used. */
function fakeBlob() {
  const kept = new Map<string, Uint8Array>();
  const client = {
    async put(pathname: string, body: Uint8Array, options: { access: string }) {
      assert.equal(options.access, 'private');
      kept.set(pathname, body);
    },
    async get(pathname: string) {
      const data = kept.get(pathname);
      return data ? { stream: new Response(new Uint8Array(data)).body } : null;
    },
    async list({ prefix, cursor }: { prefix: string; cursor?: string }) {
      const all = [...kept.keys()].filter((key) => key.startsWith(prefix)).sort();
      const from = Number(cursor ?? 0);
      return { blobs: all.slice(from, from + 2).map((pathname) => ({ pathname })), hasMore: from + 2 < all.length, cursor: String(from + 2) };
    },
    async copy(from: string, to: string, options: { access: string }) {
      assert.equal(options.access, 'private');
      assert.ok(kept.has(from));
      kept.set(to, kept.get(from)!);
    },
    async del(paths: string[]) {
      for (const key of paths) kept.delete(key);
    },
  };
  return client as unknown as BlobClient;
}

async function movesAndRemoves(files: CardFiles) {
  const bytes = new Uint8Array([1, 2, 3]);
  for (const id of ['one', 'two']) {
    await files.write('waiting', id, 'picture.webp', bytes);
    await files.write('waiting', id, 'card.json', bytes);
  }
  assert.deepEqual((await files.ids('waiting')).sort(), ['one', 'two']);
  assert.deepEqual(await files.ids('shown'), []);

  await files.move('one', 'waiting', 'shown');
  assert.deepEqual(await files.ids('waiting'), ['two']);
  assert.deepEqual(await files.ids('shown'), ['one']);
  assert.equal(await files.read('waiting', 'one', 'picture.webp'), null);
  assert.deepEqual([...(await files.read('shown', 'one', 'picture.webp'))!], [1, 2, 3]);

  await files.remove('waiting', 'two');
  assert.deepEqual(await files.ids('waiting'), []);
}

const temporary = () => mkdtemp(path.join(tmpdir(), 'cards-'));

test('keeps, moves and removes card files on disk', async () => {
  const folder = await temporary();
  try {
    await movesAndRemoves(diskFiles(folder));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test('keeps, moves and removes card files in a Blob store', () => movesAndRemoves(blobFiles(fakeBlob())));

test('shows a shared card only once it is approved', async () => {
  const folder = await temporary();
  delete process.env.BLOB_READ_WRITE_TOKEN;
  delete process.env.BLOB_STORE_ID;
  process.env.CARDS_DIR = folder;
  try {
    const { saveSharedCard, listCards, listSharedCards, moveCard, readPicture, deleteWaitingCard } = await import('./sharedCards.ts');
    const picture = await sharp({ create: { width: 40, height: 20, channels: 3, background: '#c00' } }).png().toBuffer();

    assert.equal(await saveSharedCard(new Uint8Array([1]), '', ''), 'notImage');
    assert.equal(await saveSharedCard(picture, '  An  ', 'For you'), 'saved');
    const [card] = await listCards('waiting');
    assert.deepEqual({ ...card, id: '' }, { id: '', name: 'An', note: 'For you', ratio: 2 });
    assert.deepEqual(await listSharedCards(), []);
    assert.equal(await readPicture('shown', card!.id), null);

    await moveCard(card!.id, 'shown');
    await moveCard(card!.id, 'shown');
    assert.deepEqual(await listSharedCards(), [card]);
    assert.ok(await readPicture('shown', card!.id));
    await deleteWaitingCard(card!.id);
    assert.equal((await listSharedCards()).length, 1);

    await moveCard(card!.id, 'waiting');
    assert.deepEqual(await listSharedCards(), []);
    await deleteWaitingCard(card!.id);
    assert.deepEqual(await listCards('waiting'), []);
    assert.equal(await readPicture('waiting', '../nonsense'), null);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
