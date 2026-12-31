'use client';

import { useTranslations } from 'next-intl';
import { startTransition, useRef, useState } from 'react';
import { say } from '@/components/Notice';

/** A list on the review page. Every change is saved at once, and can be taken back. */
export function useSavedList<T>(saved: T[], store: (list: T[]) => Promise<boolean>) {
  const t = useTranslations('review');
  const common = useTranslations('common');
  const [list, setList] = useState(saved);
  /** What the site has, to go back to when saving fails. */
  const kept = useRef(saved);

  /** `before` is what it goes back to when the change is taken back. */
  const save = (next: T[], said: string, before?: T[]) => {
    setList(next);
    startTransition(async () => {
      if (!(await store(next).catch(() => false))) {
        setList(kept.current);
        say({ text: t('failed') });
        return;
      }
      kept.current = next;
      say({ text: said, action: before && { label: common('undo'), onAct: () => save(before, t('undone')) } });
    });
  };

  return [list, save] as const;
}

/** The list with one of its items in another place. */
export function moved<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
