import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as blob from '@vercel/blob';
import { unstable_cache } from 'next/cache';
import { usesBlob } from '../../lib/blob.ts';
import { parsePosts, POSTS, type SocialPost } from './posts.ts';

/*
 * The posts the owner picked for the landing page on /review, in their order. One small file, in the
 * Blob store if there is one and otherwise in data/posts.json. Without it the ones in posts.ts are shown.
 */
const NAME = 'landing/posts.json';
const FILE = path.join(/* turbopackIgnore: true */ process.env.POSTS_FILE ?? path.join(process.cwd(), 'data', 'posts.json'));

export const LANDING_POSTS_TAG = 'landing-posts';

async function readFileText() {
  if (usesBlob) {
    // Straight from the store: an older copy would be kept on the landing page until the next change.
    const found = await blob.get(NAME, { access: 'private', useCache: false });
    return found?.stream ? new Response(found.stream).text() : null;
  }
  return readFile(FILE, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
}

/** Null when nothing was picked yet, or what is there is broken. Throws when the storage fails, so that is never taken for either. */
async function readSaved(): Promise<SocialPost[] | null> {
  const saved = await readFileText();
  if (saved === null) return null;
  try {
    return parsePosts(JSON.parse(saved));
  } catch {
    return null;
  }
}

export const readPosts = async () => (await readSaved()) ?? POSTS;

export async function writePosts(posts: SocialPost[]) {
  const text = JSON.stringify(posts, null, 2);
  if (usesBlob) {
    await blob.put(NAME, text, { access: 'private', allowOverwrite: true, cacheControlMaxAge: 60, contentType: 'application/json' });
    return;
  }
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, text);
}

// Without the ones in posts.ts, or a change to those would not show: what is kept here outlives a new version of the site.
const keptPosts = unstable_cache(readSaved, [LANDING_POSTS_TAG], { tags: [LANDING_POSTS_TAG] });

/** Makes the page that uses these try again after a minute, instead of keeping them until the next change. */
const forNow = unstable_cache(async () => POSTS, [LANDING_POSTS_TAG, 'for-now'], { revalidate: 60 });

/** For the landing page, which is built once and again after a change on the review page. */
export const landingPosts = () =>
  keptPosts().then(
    (saved) => saved ?? POSTS,
    (error: unknown) => {
      console.error('The posts for the landing page could not be read', error);
      return forNow();
    },
  );
