'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Tick } from '@/components/fields';
import { cardSize, photoHeight } from '@/features/design/cards';
import { useDesign } from '@/features/design/store';
import type { Design } from '@/features/design/types';
import { countStitches } from '@/features/stitch/grid';
import { getChart } from '@/features/stitch/rasterize';
import { type ThreadCode, threadLength, threadOf } from '@/features/stitch/threads';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Guide.module.css';

type Threads = Map<ThreadCode, number>;

/** Metres of every thread in a design. Null until they are counted. */
function useThreads(patterns: Design['patterns']): Threads | null {
  const [threads, setThreads] = useState<Threads | null>(null);
  useEffect(() => {
    let current = true;
    Promise.all(patterns.map(({ spec }) => getChart(spec))).then(
      (grids) => {
        if (!current) return;
        const metres: Threads = new Map();
        patterns.forEach(({ thread, cell }, i) => {
          const grid = grids[i];
          if (grid) metres.set(thread, (metres.get(thread) ?? 0) + threadLength(countStitches(grid), cell));
        });
        setThreads(metres);
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [patterns]);
  return threads;
}

interface Supply {
  id: string;
  name: string;
  note: ReactNode;
}

/** Everything this card needs, with its sizes and colours, to tick off when it is on the table. */
export function Supplies({ design }: { design: Design }) {
  const t = useTranslations();
  const { card, photo, patterns } = design;
  const { width, height } = cardSize(card);
  const threads = useThreads(patterns);
  const made = useDesign((s) => s.made);
  const setMade = useDesign((s) => s.setMade);

  const supplies: Supply[] = [
    {
      id: 'supplies.card',
      name: t('steps.supplies.card'),
      note: t('steps.supplies.cardNote', { width, height, color: t(`names.colors.${card.color}`) }),
    },
  ];
  if (card.lines) {
    supplies.push({
      id: 'supplies.lines',
      name: t('steps.supplies.lines'),
      note: t('steps.supplies.linesNote', { color: t(`names.lineColors.${card.lineColor ?? 'blue'}`) }),
    });
  }
  if (photo) {
    const size = { width: Math.round(photo.width), height: Math.round(photoHeight(photo)) };
    supplies.push({
      id: 'supplies.photo',
      name: t('steps.supplies.photo'),
      note: t(photo.mono ? 'steps.supplies.photoMono' : 'steps.supplies.photoColor', size),
    });
  }
  for (const code of new Set(patterns.map(({ thread }) => thread))) {
    const name = t(`names.threads.${code}`);
    const metres = threads?.get(code);
    supplies.push({
      id: `supplies.thread.${code}`,
      name: t('steps.supplies.thread'),
      note: (
        <>
          <span className={styles.spool} style={{ background: threadOf(code).hex }} />
          {metres ? t('steps.supplies.threadNote', { name, code, metres: Math.ceil(metres) }) : `${name}, DMC ${code}`}
        </>
      ),
    });
  }
  supplies.push({
    id: 'supplies.tools',
    name: t('steps.supplies.tools'),
    note: t(photo ? 'steps.supplies.toolsNote' : 'steps.supplies.toolsNoPhoto'),
  });

  const total = supplies.length;
  const done = supplies.filter(({ id }) => made.includes(id)).length;
  return (
    <>
      <ReadyCount done={done} total={total} />
      <ul className={styles.supplies}>
        {supplies.map(({ id, name, note }) => (
          <li key={id}>
            <Tick checked={made.includes(id)} onChange={(isReady) => setMade(id, isReady)}>
              <span>
                <strong>{name}</strong> <span>{note}</span>
              </span>
            </Tick>
          </li>
        ))}
      </ul>
      <p className={styles.hint}>
        {t('steps.supplies.sheet')}: {t('steps.supplies.sheetNote')}
      </p>
    </>
  );
}

function ReadyCount({ done, total }: { done: number; total: number }) {
  const t = useTranslations('guide');
  const text = useRef<HTMLParagraphElement>(null);
  const shown = useRef(done);
  useGSAP(
    () => {
      if (shown.current === done) return;
      const isMore = done > shown.current;
      shown.current = done;
      if (canAnimate()) gsap.from(text.current, { y: isMore ? 7 : -7, duration: 0.4, ease: 'back.out(2.5)', clearProps: 'all' });
    },
    { dependencies: [done], revertOnUpdate: true },
  );
  return (
    <p ref={text} className={styles.ready} role="status" data-all={done === total || undefined}>
      {done === total ? t('allReady') : t('ready', { done, total })}
    </p>
  );
}
