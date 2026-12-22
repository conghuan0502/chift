'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, useRef, useState } from 'react';
import { ButtonLink } from '@/components/Button';
import { CardArt } from '@/features/design/CardArt';
import { cardSize } from '@/features/design/cards';
import { type ExploreId, exploreIdeasFor } from '@/features/design/ideas';
import { StitchedEdge } from '@/features/landing/StitchedEdge';
import styles from './Explore.module.css';
import { ExploreDialog } from './ExploreDialog';
import { useDealMotion } from './useDealMotion';

/** Wide, tall, tall, wide: one row on a desk, and two rows of equal width on a phone. */
const SHOWN: ExploreId[] = ['morning', 'blink', 'birthday', 'wish'];

/** A few cards to get ideas from, and the way to all of them. */
export function Explore() {
  const t = useTranslations();
  const all = exploreIdeasFor(useLocale());
  const ideas = SHOWN.flatMap((id) => all.filter((idea) => idea.id === id));
  const [opened, setOpened] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  /** Cards that have reached their place, counted from the last one. */
  const [landed, setLanded] = useState(0);
  useDealMotion(root, setLanded);

  return (
    <section ref={root} id="explore" className={styles.section} aria-labelledby="explore-title">
      <div className={styles.top}>
        <h2 id="explore-title">{t('explore.title')}</h2>
        <div className={styles.lead}>
          <p>{t('explore.lead')}</p>
          <ButtonLink data-cta href="/explore" className={styles.cta}>
            <StitchedEdge radius={3} className={styles.seam} />
            {t('explore.openPage')}
          </ButtonLink>
        </div>
      </div>

      <ul data-wall className={styles.wall}>
        {ideas.map(({ id, design }, i) => {
          const { width, height } = cardSize(design.card);
          const title = t(`ideas.items.${id}.title`);
          return (
            <li key={id} className={styles.place} style={{ '--ratio': width / height } as CSSProperties}>
              <button
                type="button"
                data-open={id}
                className={styles.card}
                aria-haspopup="dialog"
                aria-label={t('explore.open', { title })}
                onClick={() => setOpened(id)}
              >
                <span data-deal className={styles.dealt}>
                  <span data-flip-id={id} className={styles.face}>
                    <CardArt design={design} label="" reveal={i >= ideas.length - landed ? 'load' : 'wait'} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <ExploreDialog
        items={ideas}
        opened={opened}
        onOpen={setOpened}
        thumbOf={(id) => root.current?.querySelector<HTMLElement>(`[data-open="${id}"]`) ?? null}
      />
    </section>
  );
}
