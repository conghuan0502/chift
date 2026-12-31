import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as blob from '@vercel/blob';
import { unstable_cache } from 'next/cache';
import { usesBlob } from './blob.ts';

interface SavedListOptions<T> {
  /** Where it is in the Blob store. */
  name: string;
  /** Where it is without one. */
  file: string;
  /** Names what pages keep of it, to be renewed after a change. */
  tag: string;
  /** Makes a list whole again, or gives null when it is broken. */
  parse: (value: unknown) => T[] | null;
  /** Used until the owner saves another one. */
  ready: T[];
}

/** A list the owner manages on /review. One small file, in the Blob store if there is one and otherwise on disk. */
export function savedList<T>({ name, file, tag, parse, ready }: SavedListOptions<T>) {
  async function readText() {
    if (usesBlob) {
      // Straight from the store: an older copy would be kept on the pages until the next change.
      const found = await blob.get(name, { access: 'private', useCache: false });
      return found?.stream ? new Response(found.stream).text() : null;
    }
    return readFile(/* turbopackIgnore: true */ file, 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
  }

  /** Null when nothing was saved yet, or what is there is broken. Throws when the storage fails, so that is never taken for either. */
  async function readSaved(): Promise<T[] | null> {
    const saved = await readText();
    if (saved === null) return null;
    try {
      return parse(JSON.parse(saved));
    } catch {
      return null;
    }
  }

  async function write(list: T[]) {
    const text = JSON.stringify(list, null, 2);
    if (usesBlob) {
      await blob.put(name, text, { access: 'private', allowOverwrite: true, cacheControlMaxAge: 60, contentType: 'application/json' });
      return;
    }
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
  }

  // Without the ready-made ones, or a change to those would not show: what is kept here outlives a new version of the site.
  const kept = unstable_cache(readSaved, [tag], { tags: [tag] });

  /** Makes the page that uses these try again after a minute, instead of keeping them until the next change. */
  const forNow = unstable_cache(async () => ready, [tag, 'for-now'], { revalidate: 60 });

  return {
    /** As it is now, for the owner. */
    read: async () => (await readSaved()) ?? ready,
    write,
    /** For a page that is built once, and again after a change on the review page. */
    forPage: () =>
      kept().then(
        (saved) => saved ?? ready,
        (error: unknown) => {
          console.error(`${name} could not be read`, error);
          return forNow();
        },
      ),
  };
}
