'use client';

import { useEffect, useState } from 'react';
import { isCovered } from '@/features/splash/cover';
import { usePathname } from '@/i18n/navigation';
import { BookmarkToast } from './BookmarkToast';
import { isBookmarkKey, isDue, PATIENCE, recall, remember, type Way, wayToBookmark } from './reminder';

/** Where people look around. In the studio and the guide they are at work. */
const PAGES = ['/', '/explore'];

/** Seconds on the site so far, on any page. Kept here because another language starts the layout again. */
let spent = 0;

/** The opening of the landing page has its main button where the reminder hangs. */
const isAtOpening = (pathname: string) => pathname === '/' && window.scrollY < window.innerHeight * 0.8;

/** Someone is typing, or something else is open. It waits for a better moment. */
const isBusy = () =>
  isCovered() ||
  Boolean(document.querySelector('dialog[open], header [aria-expanded="true"]')) ||
  Boolean(document.activeElement?.matches('input, textarea, select, iframe'));

/** Reminds people to bookmark the site: after a while, at most once a week, and never again once they say so. */
export function BookmarkReminder() {
  const pathname = usePathname();
  const [way, setWay] = useState<Way | null>(null);

  useEffect(() => {
    const found = wayToBookmark(navigator);
    if (!found) return;
    let here = 0;
    const clock = setInterval(() => {
      if (document.hidden) return;
      spent += 1;
      here += 1;
      if (spent < PATIENCE.site || here < PATIENCE.page || !PAGES.includes(pathname) || isAtOpening(pathname) || isBusy()) return;
      // Read this late, as it may have been shown or stopped in another tab.
      const memory = recall();
      if (memory && isDue(memory, Date.now()) && remember({ shownAt: Date.now() })) setWay(found);
      clearInterval(clock);
    }, 1000);
    // Whoever knows the keys needs no reminder.
    const onKey = (event: KeyboardEvent) => {
      if (isBookmarkKey(event, found)) remember({ stopped: true });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearInterval(clock);
      window.removeEventListener('keydown', onKey);
      setWay(null);
    };
  }, [pathname]);

  // Stays in the page while it is empty, so screen readers hear it arrive.
  return <div role="status">{way && <BookmarkToast way={way} onClose={() => setWay(null)} />}</div>;
}
