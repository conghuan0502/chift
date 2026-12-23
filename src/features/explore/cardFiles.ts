import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type * as Blob from '@vercel/blob';

/** Where a card is: sent in and not looked at yet, or on the Explore page. */
export type Folder = 'waiting' | 'shown';
export type CardFile = 'picture.webp' | 'card.json';

/** The two places cards can be kept. Each card is a folder with its picture and its details. */
export interface CardFiles {
  ids(folder: Folder): Promise<string[]>;
  read(folder: Folder, id: string, file: CardFile): Promise<Uint8Array | null>;
  write(folder: Folder, id: string, file: CardFile, data: Uint8Array): Promise<void>;
  move(id: string, from: Folder, to: Folder): Promise<void>;
  remove(folder: Folder, id: string): Promise<void>;
}

export function diskFiles(root: string): CardFiles {
  const at = (folder: Folder, ...rest: string[]) => path.join(root, folder, ...rest);
  return {
    ids: async (folder) => readdir(at(folder)).catch(() => []),
    read: (folder, id, file) => readFile(at(folder, id, file)).catch(() => null),
    async write(folder, id, file, data) {
      await mkdir(at(folder, id), { recursive: true });
      // So there is somewhere to move it to by hand.
      await mkdir(at('shown'), { recursive: true });
      await writeFile(at(folder, id, file), data);
    },
    async move(id, from, to) {
      await mkdir(at(to), { recursive: true });
      await rename(at(from, id), at(to, id));
    },
    remove: (folder, id) => rm(at(folder, id), { recursive: true, force: true }),
  };
}

export type BlobClient = Pick<typeof Blob, 'put' | 'get' | 'list' | 'copy' | 'del'>;

/** A private Vercel Blob store: nothing in it has a public address. */
export function blobFiles(blob: BlobClient): CardFiles {
  const at = (folder: Folder, id: string, file: CardFile) => `cards/${folder}/${id}/${file}`;
  // Short, so a card that was taken off the page does not linger.
  const options = { access: 'private', allowOverwrite: true, cacheControlMaxAge: 60 } as const;
  const both = ['picture.webp', 'card.json'] as const;

  return {
    // A card counts once its details are there, which are written last.
    async ids(folder) {
      const prefix = `cards/${folder}/`;
      const ids: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await blob.list({ prefix, cursor });
        for (const { pathname } of page.blobs) {
          const [id, file] = pathname.slice(prefix.length).split('/');
          if (file === 'card.json') ids.push(id!);
        }
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return ids;
    },
    async read(folder, id, file) {
      const found = await blob.get(at(folder, id, file), { access: 'private' });
      return found?.stream ? new Uint8Array(await new Response(found.stream).arrayBuffer()) : null;
    },
    async write(folder, id, file, data) {
      const contentType = file === 'card.json' ? 'application/json' : 'image/webp';
      await blob.put(at(folder, id, file), Buffer.from(data), { ...options, contentType });
    },
    // Copies both before deleting either, so a move that fails halfway can be tried again.
    async move(id, from, to) {
      for (const file of both) await blob.copy(at(from, id, file), at(to, id, file), options);
      await blob.del(both.map((file) => at(from, id, file)));
    },
    remove: (folder, id) => blob.del(both.map((file) => at(folder, id, file))),
  };
}
