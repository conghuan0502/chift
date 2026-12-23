'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { useDesign } from '@/features/design/store';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import type { Problem } from './checks';
import styles from './Studio.module.css';

export type TabId = 'card' | 'photo' | 'stitches';

/** Sums up a part of the card under its tab, and says when something there needs a look. */
export function TabNote({ tab, problems }: { tab: TabId; problems: Problem[] }) {
  const t = useTranslations();
  const size = useDesign((s) => s.card.size);
  const photo = useDesign((s) => (s.photo ? (s.photo.sample ? 'sample' : 'own') : 'none'));
  const count = useDesign((s) => s.patterns.length);
  const note = useRef<HTMLSpanElement>(null);

  const toCheck = new Set(problems.flatMap((p) => (p.kind === 'sample' ? [] : p.pattern.id))).size;
  const isProblem = tab === 'stitches' && toCheck > 0;
  const text = {
    card: t(`names.sizes.${size}`),
    photo: t(`studio.tabNotes.${photo}`),
    stitches: toCheck ? t('studio.tabNotes.check', { count: toCheck }) : count ? t('studio.tabNotes.count', { count }) : t('studio.tabNotes.none'),
  }[tab];

  // Hops when it changes, because the change was usually made somewhere else.
  const shown = useRef(text);
  useGSAP(
    () => {
      if (shown.current === text) return;
      shown.current = text;
      if (canAnimate()) gsap.from(note.current, { y: 7, autoAlpha: 0, duration: 0.4, ease: 'back.out(2.5)', clearProps: 'all' });
    },
    { dependencies: [text], revertOnUpdate: true },
  );

  return (
    <span ref={note} className={styles.tabNote} data-problem={isProblem ? '' : undefined}>
      {text}
    </span>
  );
}
