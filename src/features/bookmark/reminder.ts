/** What a browser keeps about the reminder. */
export interface Memory {
  /** When it was last shown, in milliseconds. */
  shownAt?: number;
  /** Someone asked not to see it again, or has bookmarked the site. */
  stopped?: boolean;
}

const KEY = 'chift-bookmark';

/** Seconds someone looks around on the site before it comes up, and on the page it comes up on. */
export const PATIENCE = { site: 45, page: 8 };
/** Days before it comes up again. */
const RESTS = 7;

const DAY = 86_400_000;

export const isDue = ({ shownAt, stopped }: Memory, now: number) =>
  // A clock that was put back must not silence it for years.
  !stopped && (shownAt === undefined || Math.abs(now - shownAt) >= RESTS * DAY);

/** How a bookmark is made here. No browser lets a page do it by itself. */
export type Way = 'ctrl' | 'command' | 'share' | 'menu';

/** The browsers inside other apps, which keep no bookmarks. */
const IN_APP = /; wv\)|FBA[NV]|Instagram|Barcelona|TikTok|musical_ly|Bytedance|Zalo|\bLine\//i;

export function wayToBookmark({ userAgent, maxTouchPoints }: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): Way | null {
  if (IN_APP.test(userAgent)) return null;
  // An iPad says it is a Mac, but no Mac can be touched.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'share';
  if (/Android/.test(userAgent)) return 'menu';
  return /Macintosh/.test(userAgent) ? 'command' : 'ctrl';
}

type Keys = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>;

/** The keys that open the bookmark window of the browser. */
export const isBookmarkKey = ({ key, ctrlKey, metaKey, shiftKey, altKey }: Keys, way: Way | null) =>
  key.toLowerCase() === 'd' && !shiftKey && !altKey && (way === 'ctrl' ? ctrlKey && !metaKey : metaKey && !ctrlKey);

/** Null when this browser keeps nothing. It could not be told to stop then, so it never starts. */
export function recall(): Memory | null {
  try {
    const memory: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return memory && typeof memory === 'object' ? memory : {};
  } catch {
    return null;
  }
}

/** True when it was kept. */
export function remember(change: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...recall(), ...change }));
    return true;
  } catch {
    return false;
  }
}
