'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/Button';
import { CardArt } from '@/features/design/CardArt';
import { type IdeaId, ideasFor } from '@/features/design/ideas';
import type { Design } from '@/features/design/types';
import { Link } from '@/i18n/navigation';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Ending.module.css';

/** Different occasions, so one of them is likely to be the next. The first ones that are not this card are shown. */
const NEXT: IdeaId[] = ['birthday', 'love', 'home', 'thank-you'];
const SHOWN = 3;

/** What to do with a finished card: show it to others, or start the next one, which can be the same again. */
export function Ending({ design, onRestart }: { design: Design; onRestart: () => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const list = useRef<HTMLUListElement>(null);
  const ideas = NEXT.flatMap((id) => ideasFor(locale).filter((idea) => idea.id === id))
    .filter((idea) => idea.design.photo?.src !== design.photo?.src)
    .slice(0, SHOWN);

  // Dealt onto the table once they can be seen, which is after some scrolling on a phone.
  useGSAP(
    () => {
      if (!list.current || !canAnimate()) return;
      const deal = gsap.from(list.current.children, {
        paused: true,
        y: 46,
        rotation: (i) => [-14, 9, 16][i],
        autoAlpha: 0,
        duration: 0.6,
        ease: 'back.out(1.5)',
        stagger: 0.09,
        delay: 0.25,
        clearProps: 'all',
      });
      const watcher = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        deal.play();
        watcher.disconnect();
      });
      watcher.observe(list.current);
      return () => watcher.disconnect();
    },
    { scope: list },
  );

  return (
    <>
      <section className={styles.section}>
        <h3>{t('guide.shareTitle')}</h3>
        <p>{t('guide.shareText')}</p>
        <Link href="/explore">{t('guide.seeExplore')}</Link>
      </section>
      <section className={styles.section}>
        <h3>{t('guide.anotherTitle')}</h3>
        <p>{t('guide.anotherText')}</p>
        <ul ref={list} className={styles.ideas}>
          {ideas.map((idea) => (
            <li key={idea.id}>
              <Link href={{ pathname: '/studio', query: { idea: idea.id } }} className={styles.idea}>
                <CardArt design={idea.design} label={t('guide.startFrom', { title: t(`ideas.items.${idea.id}.title`) })} />
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/explore">{t('ideas.more')}</Link>
        <Button onClick={onRestart}>{t('guide.restart')}</Button>
      </section>
    </>
  );
}
