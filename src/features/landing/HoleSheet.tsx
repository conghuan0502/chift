'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { CardArt } from '@/features/design/CardArt';
import { cardSize } from '@/features/design/cards';
import { IDEAS } from '@/features/design/ideas';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { SCRUB } from '@/lib/gsapPlugins/scrollTrigger';
import styles from './HoleSheet.module.css';
import { PatternHoles } from './PatternHoles';

const { design } = IDEAS[1];
const { width, height } = cardSize(design.card);

export function HoleSheet() {
  const t = useTranslations('holeSheet');
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          '[data-sheet]',
          { xPercent: 0, yPercent: 0, rotation: 0 },
          {
            xPercent: 34,
            yPercent: 26,
            rotation: 5,
            ease: 'power1.inOut',
            scrollTrigger: { trigger: '[data-desk]', start: 'top 45%', end: 'bottom 75%', scrub: SCRUB },
          },
        );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={`${styles.section} squared`} aria-labelledby="sheet-title">
      <div className={styles.text}>
        <h2 data-rise id="sheet-title">{t('title')}</h2>
        <p data-rise>
          {t('text')}
        </p>
      </div>
      <div data-desk className={styles.desk}>
        <div className={styles.card}>
          <CardArt design={design} label={t('cardLabel')} />
        </div>
        <svg data-sheet className={styles.sheet} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t('sheetLabel')}>
          <rect width={width} height={height} fill="#fff" />
          {design.patterns.map((pattern) => (
            <PatternHoles key={pattern.id} pattern={pattern} />
          ))}
        </svg>
      </div>
    </section>
  );
}
