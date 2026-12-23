'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useRef } from 'react';
import { CardBase, PatternArt, PhotoArt, placeOf } from '@/features/design/CardArt';
import { cardSize } from '@/features/design/cards';
import { layersDesign } from '@/features/design/ideas';
import type { Pattern } from '@/features/design/types';
import { HolesArt } from '@/features/stitch/HolesArt';
import { useChart } from '@/features/stitch/useChart';
import { gsap, useGSAP } from '@/lib/gsap';
import '@/lib/gsapPlugins/scrollTrigger';
import styles from './Layers.module.css';

const LAYERS = ['card', 'photo', 'pattern', 'stitching'] as const;

const WHEN_NEAR = {};

function PatternHoles({ pattern }: { pattern: Pattern }) {
  const chart = useChart(pattern.spec);
  return (
    chart && (
      <g transform={placeOf(pattern, chart.grid)}>
        <HolesArt grid={chart.grid} size={0.34} />
      </g>
    )
  );
}

export function Layers() {
  const t = useTranslations('layers');
  const locale = useLocale();
  const design = useMemo(() => layersDesign(locale), [locale]);
  const { width, height } = cardSize(design.card);
  const viewBox = `0 0 ${width} ${height}`;
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        { motion: '(prefers-reduced-motion: no-preference)', small: '(max-width: 820px)' },
        (context) => {
          if (!context.conditions?.motion) return;
          const gap = context.conditions.small ? 56 : 115;
          const items = gsap.utils.toArray<HTMLElement>('[data-item]');
          const [, photo, sheet, stitching] = gsap.utils.toArray<HTMLElement>('[data-layer]');

          gsap.set('[data-stack]', { rotationX: 54, rotationZ: -34, scale: 0.74, yPercent: 20 });
          gsap.set([photo, sheet, stitching], { z: (i: number) => (i + 1) * gap });

          const highlight = (progress: number) => {
            const active = Math.min(items.length - 1, Math.floor(progress * items.length));
            items.forEach((item, i) => item.toggleAttribute('data-active', i === active));
          };
          highlight(0);

          gsap
            .timeline({
              defaults: { duration: 1, ease: 'power2.inOut' },
              scrollTrigger: {
                trigger: root.current,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.6,
                onUpdate: (self) => highlight(self.progress),
              },
            })
            .to(photo, { z: 1 }, 0.7)
            .to(sheet, { z: 2 }, 1.7)
            .to(sheet, { autoAlpha: 0, x: '-=60', z: 60, duration: 0.6 }, 2.8)
            .to(stitching, { z: 3 }, 2.8)
            .to('[data-stack]', { rotationX: 0, rotationZ: -3, scale: 1, yPercent: 0 }, 3.1)
            .to({}, { duration: 0.25 });

          return () => items.forEach((item) => item.removeAttribute('data-active'));
        },
        root,
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.section} aria-labelledby="layers-title">
      <div className={styles.sticky}>
        <div className={styles.text}>
          <h2 id="layers-title">{t('title')}</h2>
          <ol className={styles.list}>
            {LAYERS.map((layer) => (
              <li key={layer} data-item className={styles.item}>
                <h3>{t(`${layer}.name`)}</h3>
                <p>{t(`${layer}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.scene} aria-hidden>
          <div data-stack className={styles.stack}>
            <svg data-layer className={styles.base} viewBox={viewBox}>
              <CardBase card={design.card} />
            </svg>
            <svg data-layer viewBox={viewBox}>
              {design.photo && <PhotoArt photo={design.photo} sizing={WHEN_NEAR} />}
            </svg>
            <svg data-layer className={styles.sheet} viewBox={viewBox}>
              <rect width={width} height={height} fill="#fff" fillOpacity="0.72" stroke="#bdb6b3" strokeWidth="0.4" />
              {design.patterns.map((pattern) => (
                <PatternHoles key={pattern.id} pattern={pattern} />
              ))}
            </svg>
            <svg data-layer viewBox={viewBox}>
              {design.patterns.map((pattern) => (
                <PatternArt key={pattern.id} pattern={pattern} />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
