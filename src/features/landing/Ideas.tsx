'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { CardArt } from '@/features/design/CardArt';
import { ideasFor } from '@/features/design/ideas';
import { Needle } from '@/features/guide/Needle';
import styles from './Ideas.module.css';
import { useIdeasMotion } from './useIdeasMotion';

export function Ideas() {
  const t = useTranslations('ideas');
  // The first idea is already the opening picture, and the wall has five places.
  const shown = ideasFor(useLocale()).slice(1, 6);
  const root = useRef<HTMLElement>(null);
  /** Cards that lie on the table, which can be sewn. */
  const [landed, setLanded] = useState<number[]>([]);
  useIdeasMotion(root, (index) => setLanded((was) => [...was, index]));

  return (
    <section ref={root} id="ideas" className={styles.section} aria-labelledby="ideas-title">
      <svg className={styles.thread} aria-hidden>
        <path data-thread />
        <g data-needle>
          {/* Laid flat, with its eye where the thread ends. */}
          <g transform="translate(98 0) rotate(-90) scale(20)">
            <Needle />
          </g>
        </g>
      </svg>
      <h2 id="ideas-title">{t('title')}</h2>
      <div className={styles.lead}>
        <p>{t('lead')}</p>
        <Link href="/explore">{t('more')}</Link>
      </div>
      <ul className={styles.wall}>
        {shown.map(({ id, design }, i) => (
          <li key={id} className={styles.idea}>
            <Link href={{ pathname: '/studio', query: { idea: id } }}>
              <span data-card className={styles.card}>
                <span className={styles.face}>
                  <CardArt design={design} label="" reveal={landed.includes(i) ? 'load' : 'wait'} />
                </span>
              </span>
              <div className={styles.caption}>
                <h3>{t(`items.${id}.title`)}</h3>
                <p>{t(`items.${id}.note`)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
