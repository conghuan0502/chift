import assert from 'node:assert/strict';

/*
 * For tests: stands in for "@vercel/blob" and keeps blobs in memory.
 * Lists two to a page so that paging is used.
 */
export const kept = new Map<string, Uint8Array>();
/** What was asked of the store, such as "get cards/shown/…". */
export const calls: string[] = [];
/** Addresses that fail to be read, as in a brief outage. */
export const failing = new Set<string>();

export async function put(pathname: string, body: Uint8Array | string, options: { access: string }) {
  calls.push(`put ${pathname}`);
  assert.equal(options.access, 'private');
  kept.set(pathname, typeof body === 'string' ? new TextEncoder().encode(body) : body);
}

export async function get(pathname: string) {
  calls.push(`get ${pathname}`);
  if (failing.has(pathname)) throw new Error('Failed to fetch blob: 503');
  const data = kept.get(pathname);
  return data ? { stream: new Response(new Uint8Array(data)).body } : null;
}

export async function list({ prefix, cursor }: { prefix: string; cursor?: string }) {
  calls.push(`list ${prefix}`);
  const all = [...kept.keys()].filter((key) => key.startsWith(prefix)).sort();
  const from = Number(cursor ?? 0);
  return { blobs: all.slice(from, from + 2).map((pathname) => ({ pathname })), hasMore: from + 2 < all.length, cursor: String(from + 2) };
}

export async function copy(from: string, to: string, options: { access: string }) {
  calls.push(`copy ${from}`);
  assert.equal(options.access, 'private');
  assert.ok(kept.has(from));
  kept.set(to, kept.get(from)!);
}

export async function del(paths: string[]) {
  calls.push(`del ${paths.join(' ')}`);
  for (const key of paths) kept.delete(key);
}
