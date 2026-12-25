export type Platform = 'TikTok' | 'Instagram' | 'Threads';

/** A post by somebody else, shown on the landing page. */
export interface SocialPost {
  url: string;
  account: string;
}

export const MOST_POSTS = 12;

/** What is shown until the owner picks other posts on the review page. */
export const POSTS: SocialPost[] = [
  { account: 'dottyhour', url: 'https://www.instagram.com/p/DhUqTJqMf69/' },
  { account: 'cindypatriciia', url: 'https://www.threads.com/@cindypatriciia/post/DgsJBDhmuxq' },
  { account: 'ladylaurenstitching', url: 'https://www.instagram.com/p/Dg8AeQgmm11/' },
  { account: 'capitalstitchco', url: 'https://www.threads.com/@capitalstitchco/post/DOtic6pkd4I' },
];

interface Embed {
  platform: Platform;
  /** The page the platform offers for showing the post inside another one. Needs no script of theirs here. */
  src: string;
  profile: string;
}

/** Where to load a post from, and where its account is. */
export function embedOf({ url, account }: SocialPost): Embed {
  const { hostname, pathname } = new URL(url);
  const site = hostname.replace(/^www\./, '');
  if (site === 'tiktok.com') {
    const id = pathname.match(/\/video\/(\d+)/)?.[1];
    if (id) return { platform: 'TikTok', src: `https://www.tiktok.com/player/v1/${id}?rel=0`, profile: `https://www.tiktok.com/@${account}` };
  }
  if (site === 'instagram.com') {
    const [, kind, id] = pathname.match(/\/(p|reel)\/([\w-]+)/) ?? [];
    if (id) return { platform: 'Instagram', src: `https://www.instagram.com/${kind}/${id}/embed/`, profile: `https://www.instagram.com/${account}/` };
  }
  if (site === 'threads.com' || site === 'threads.net') {
    const id = pathname.match(/\/post\/([\w-]+)/)?.[1];
    if (id) return { platform: 'Threads', src: `https://www.threads.com/@${account}/post/${id}/embed`, profile: `https://www.threads.com/@${account}` };
  }
  throw new Error(`Not the address of a post: ${url}`);
}

/** How tall an embedded post says it is. Instagram sends JSON, Threads only the number. TikTok videos always fill their frame. */
export function heightOf(message: unknown): number | undefined {
  let height = message;
  if (typeof message === 'string') {
    try {
      const sent = JSON.parse(message);
      height = sent?.type === 'MEASURE' ? sent.details?.height : sent;
    } catch {
      return undefined;
    }
  }
  return typeof height === 'number' && height > 0 ? height : undefined;
}

/**
 * Whether TikTok's player says it has no video to show. That is so for one that was removed, and for a while for every video
 * when a site asks for many: TikTok counts per domain, and localhost is often over the limit.
 * From 3000 on it is about playing, which the player deals with itself.
 */
export function isRefused(message: unknown): boolean {
  const { type, value } = (message ?? {}) as { type?: unknown; value?: { errorCode?: unknown } };
  return type === 'onPlayerError' && typeof value?.errorCode === 'number' && value.errorCode < 3000;
}

const ACCOUNT = /^[\w.-]{1,40}$/;

/** A name as people type it, with or without the @. */
export const tidyAccount = (name: string) => name.trim().replace(/^@/, '');

/**
 * What a pasted link leads to. The account is only there when the link names it, which those of Instagram mostly do not.
 * TikTok's app gives short links, which have to be followed to find out.
 */
export type ReadLink = { url: string; account?: string } | { short: string } | null;

/** Finds a post in what someone pasted: a link from an app or the address bar, also with words around it. */
export function readLink(pasted: string): ReadLink {
  const found = pasted.match(/(?<![\w.-])(?:https?:\/\/)?(?:[\w-]+\.)*(?:tiktok\.com|instagram\.com|threads\.(?:com|net))\/\S*/i)?.[0];
  if (!found) return null;
  let address: URL;
  try {
    address = new URL(/^https?:/i.test(found) ? found : `https://${found}`);
  } catch {
    return null;
  }
  const site = address.hostname.replace(/^(www|m)\./, '');
  const { pathname } = address;
  if (site === 'vm.tiktok.com' || site === 'vt.tiktok.com' || (site === 'tiktok.com' && pathname.startsWith('/t/'))) {
    return pathname.length > 4 ? { short: `https://${address.hostname}${pathname}` } : null;
  }
  if (site === 'tiktok.com') {
    const [, account, id] = pathname.match(/^\/@([\w.-]+)\/video\/(\d+)/) ?? [];
    return id ? { url: `https://www.tiktok.com/@${account}/video/${id}`, account } : null;
  }
  if (site === 'instagram.com') {
    const [, account, kind, id] = pathname.match(/^(?:\/([\w.]+))?\/(p|reels?|tv)\/([\w-]+)/) ?? [];
    // Links that start with "share" have another number in them, which cannot be shown.
    if (!id || account === 'share') return null;
    return { url: `https://www.instagram.com/${kind.startsWith('reel') ? 'reel' : 'p'}/${id}/`, account };
  }
  if (site === 'threads.com' || site === 'threads.net') {
    const [, account, id] = pathname.match(/^\/@([\w.]+)\/post\/([\w-]+)/) ?? [];
    return id ? { url: `https://www.threads.com/@${account}/post/${id}`, account } : null;
  }
  return null;
}

export type PostProblem = 'link' | 'account' | 'twice';

/** What is wrong with each post, or null for the ones that can be shown. */
export function problemsOf(posts: SocialPost[]): (PostProblem | null)[] {
  const urls = posts.map(({ url }) => {
    const read = readLink(url);
    return read && 'url' in read ? read.url : null;
  });
  return posts.map(({ account }, i) => {
    if (!urls[i]) return 'link';
    if (urls.indexOf(urls[i]) < i) return 'twice';
    return ACCOUNT.test(tidyAccount(account)) ? null : 'account';
  });
}

/** Posts from outside, such as a request or a file, made whole again. Null when any of them cannot be shown. */
export function parsePosts(value: unknown): SocialPost[] | null {
  if (!Array.isArray(value) || value.length > MOST_POSTS) return null;
  if (!value.every((post) => typeof post?.url === 'string' && typeof post.account === 'string')) return null;
  if (problemsOf(value).some(Boolean)) return null;
  return value.map(({ url, account }: SocialPost) => {
    const read = readLink(url) as { url: string; account?: string };
    return { url: read.url, account: read.account ?? tidyAccount(account) };
  });
}
