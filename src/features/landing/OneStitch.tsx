'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Needle } from '@/features/guide/Needle';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { SCRUB } from '@/lib/gsapPlugins/scrollTrigger';
import styles from './OneStitch.module.css';

const MOVES = ['move1', 'move2', 'move3'] as const;

const HOLES = [
  [0, 0],
  [10, 0],
  [0, 10],
  [10, 10],
];

export function OneStitch() {
  const t = useTranslations('oneStitch');
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const needle = '[data-needle]';
        gsap.set(needle, { x: 1, y: 14, rotation: 38, transformOrigin: '50% 100%', autoAlpha: 1 });
        gsap.set('[data-slant]', { strokeDashoffset: 1 });
        gsap.set('[data-move]', { opacity: 0.7 });
        gsap
          .timeline({
            defaults: { duration: 1, ease: 'power1.inOut' },
            scrollTrigger: { trigger: '[data-drawing]', start: 'top 62%', end: 'bottom 72%', scrub: SCRUB },
          })
          .to(needle, { x: 0.6, y: 9.4, duration: 0.5 })
          .to('[data-move="0"]', { opacity: 1, duration: 0.2 }, 0)
          .to(needle, { x: 9.4, y: 0.6 }, 0.6)
          .to('[data-slant="0"]', { strokeDashoffset: 0 }, 0.6)
          .to('[data-move="1"]', { opacity: 1, duration: 0.2 }, 0.6)
          .to(needle, { x: 9.4, y: 9.4, duration: 0.5 }, 1.8)
          .to('[data-move="2"]', { opacity: 1, duration: 0.2 }, 1.8)
          .to(needle, { x: 0.6, y: 0.6 }, 2.4)
          .to('[data-slant="1"]', { strokeDashoffset: 0 }, 2.4)
          .to(needle, { x: -3, y: -4, autoAlpha: 0, duration: 0.6 }, 3.5);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="stitch" className={styles.section} aria-labelledby="stitch-title">
      <div className={styles.text}>
        <h2 data-rise id="stitch-title">{t('title')}</h2>
        <ol>
          {MOVES.map((move, i) => (
            <li key={move} data-move={i}>
              {t(move)}
            </li>
          ))}
        </ol>
        <p data-rise className={styles.note}>
          {t('note')}
        </p>
      </div>
      <svg data-drawing className={styles.drawing} viewBox="-3 -6 18 19" aria-hidden>
        {HOLES.map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="0.62" fill="#8c3a4f" />
        ))}
        {[
          { d: 'M0.6 9.4L9.4 0.6', id: 0 },
          { d: 'M9.4 9.4L0.6 0.6', id: 1 },
        ].map(({ d, id }) => (
          <g key={id} fill="none" strokeLinecap="round">
            <path data-slant={id} pathLength={1} d={d} className={styles.edge} />
            <path data-slant={id} pathLength={1} d={d} className={styles.strand} />
            <path data-slant={id} pathLength={1} d={d} className={styles.shine} />
          </g>
        ))}
        <g data-needle style={{ visibility: 'hidden' }}>
          <g transform="scale(1.35)">
            <Needle />
          </g>
        </g>
      </svg>
    </section>
  );
}
