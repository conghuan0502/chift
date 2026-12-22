'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { cardSize, photoHeight } from '@/features/design/cards';
import type { Design } from '@/features/design/types';
import { countStitches } from '@/features/stitch/grid';
import { getChart } from '@/features/stitch/rasterize';
import { type ThreadCode, threadLength, threadOf } from '@/features/stitch/threads';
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

/** Everything this card needs, with its sizes and colours. */
export function Supplies({ design }: { design: Design }) {
  const t = useTranslations();
  const { card, photo, patterns } = design;
  const { width, height } = cardSize(card);
  const threads = useThreads(patterns);
  return (
    <dl className={styles.supplies}>
      <div>
        <dt>{t('steps.supplies.card')}</dt>
        <dd>{t('steps.supplies.cardNote', { width, height, color: t(`names.colors.${card.color}`) })}</dd>
      </div>
      {card.lines && (
        <div>
          <dt>{t('steps.supplies.lines')}</dt>
          <dd>{t('steps.supplies.linesNote', { color: t(`names.lineColors.${card.lineColor ?? 'blue'}`) })}</dd>
        </div>
      )}
      {photo && (
        <div>
          <dt>{t('steps.supplies.photo')}</dt>
          <dd>
            {t(photo.mono ? 'steps.supplies.photoMono' : 'steps.supplies.photoColor', {
              width: Math.round(photo.width),
              height: Math.round(photoHeight(photo)),
            })}
          </dd>
        </div>
      )}
      <div>
        <dt>{t('steps.supplies.thread')}</dt>
        <dd>
          <ul>
            {[...(threads ?? [])].map(([code, metres]) => (
              <li key={code}>
                <span style={{ background: threadOf(code).hex }} />
                {t('steps.supplies.threadNote', { name: t(`names.threads.${code}`), code, metres: Math.ceil(metres) })}
              </li>
            ))}
          </ul>
        </dd>
      </div>
      <div>
        <dt>{t('steps.supplies.sheet')}</dt>
        <dd>{t('steps.supplies.sheetNote')}</dd>
      </div>
      <div>
        <dt>{t('steps.supplies.tools')}</dt>
        <dd>{t(photo ? 'steps.supplies.toolsNote' : 'steps.supplies.toolsNoPhoto')}</dd>
      </div>
    </dl>
  );
}
