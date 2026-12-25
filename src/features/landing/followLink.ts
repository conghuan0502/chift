import { readLink } from './posts.ts';

const MOST_HOPS = 4;

/** Follows a short link of TikTok to the address of its post. Null when it does not lead to one. Asks nothing of any other site. */
export async function followLink(link: string): Promise<string | null> {
  let read = readLink(link);
  for (let hop = 0; hop < MOST_HOPS && read && 'short' in read; hop++) {
    const answer = await fetch(read.short, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null);
    read = readLink(answer?.headers.get('location') ?? '');
  }
  return read && 'url' in read ? read.url : null;
}
