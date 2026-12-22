'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { EXPLORE_IDS, exploreIdeasFor, ideasFor } from '@/features/design/ideas';
import { CardCanvas } from './canvas/CardCanvas';
import { ExploreDialog } from './ExploreDialog';
import styles from './ExplorePage.module.css';
import { mix, type SharedCard } from './items';
import { ShareCard } from './ShareCard';

interface ExplorePageProps {
  header: ReactNode;
  shared: SharedCard[];
}

/** Every ready-made card and every card people shared, on one canvas. */
export function ExplorePage({ header, shared }: ExplorePageProps) {
  const t = useTranslations('explore');
  const locale = useLocale();
  const items = useMemo(() => {
    const others = ideasFor(locale).filter(({ id }) => !EXPLORE_IDS.some((known) => known === id));
    return mix([...exploreIdeasFor(locale), ...others], shared);
  }, [locale, shared]);
  const [opened, setOpened] = useState<string | null>(null);
  const main = useRef<HTMLElement>(null);

  /** A card can be on the canvas more than once. This picks the one just used, or else the nearest to the middle. */
  const thumbOf = (id: string) => {
    const box = main.current!.getBoundingClientRect();
    const distance = (place: HTMLElement) => {
      if (place.tabIndex === 0) return -1;
      const { left, top, width, height } = place.getBoundingClientRect();
      return Math.hypot(left + width / 2 - box.left - box.width / 2, top + height / 2 - box.top - box.height / 2);
    };
    const copies = [...main.current!.querySelectorAll<HTMLElement>('[data-place]')].filter((place) => place.querySelector(`[data-flip-id="${id}"]`));
    return copies.sort((a, b) => distance(a) - distance(b))[0] ?? null;
  };

  return (
    <div className={styles.page}>
      {header}
      <main ref={main} className={styles.main}>
        <div className={styles.bar}>
          <h1>{t('pageTitle')}</h1>
          <p className={styles.hint}>{t('drag')}</p>
        </div>
        <CardCanvas items={items} onOpen={setOpened} />
        <ShareCard />
      </main>
      <ExploreDialog items={items} opened={opened} onOpen={setOpened} thumbOf={thumbOf} />
    </div>
  );
}
