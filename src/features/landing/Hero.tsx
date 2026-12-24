'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { elegant, wide } from '@/app/fonts';
import { ButtonLink } from '@/components/Button';
import { findIdea } from '@/features/design/ideas';
import type { EnvelopeStyle } from './Envelope';
import styles from './Hero.module.css';
import { HeroBackdrop } from './HeroBackdrop';
import { HeroCard, type HeroCardProps } from './HeroCard';
import { Resewn } from './Resewn';
import { useHeroMotion } from './useHeroMotion';

/** The middle one lies on top, and both sides go down from there. Some rest half open, one just ajar. */
const PILE = [
  { id: 'trip', rest: 0.72, tilt: -4, drop: 6, envelope: { paper: '#c3dcee', lining: '#28386b', motif: 'star', thread: '3865' } },
  { id: 'love', rest: 0.64, tilt: 3, drop: 6, envelope: { paper: '#f6bccb', lining: '#cb2030', motif: 'openHeart', thread: '321' } },
  { id: 'joke', rest: 0, tilt: -2, drop: -14, envelope: { paper: '#efe9de', lining: '#cb2030', motif: 'heart', thread: '321', printed: true } },
  { id: 'thank-you', rest: 0.68, tilt: 2.5, drop: 4, envelope: { paper: '#c5d6a4', lining: '#476b3b', motif: 'flower', thread: '3346' } },
  { id: 'home', rest: 0.17, tilt: -3, drop: -6, envelope: { paper: '#fae58f', lining: '#f28019', motif: 'flower', thread: '740' } },
  { id: 'sunday', rest: 0.7, tilt: 5, drop: -6, envelope: { paper: '#e0b98c', lining: '#653a1e', motif: 'cherries', thread: '321' } },
];

const MIDDLE = 2;

const Letters = ({ text }: { text: string }) =>
  [...text].map((letter, i) => (
    <span key={i} data-letter className={styles.letter}>
      <span>{letter === ' ' ? '\u00a0' : letter}</span>
    </span>
  ));

export function Hero() {
  const t = useTranslations();
  const locale = useLocale();
  const pile = PILE.flatMap(({ id, envelope, ...place }, i): HeroCardProps[] => {
    const idea = findIdea(id, locale);
    const layer = PILE.length - Math.abs(i - MIDDLE);
    return idea ? [{ idea, envelope: envelope as EnvelopeStyle, layer, ...place }] : [];
  });
  const root = useRef<HTMLElement>(null);
  useHeroMotion(root);

  return (
    <section ref={root} className={`${styles.hero} ${elegant.variable} ${wide.variable} squared`}>
      <h1 className="visually-hidden">{t('hero.title')}</h1>

      <HeroBackdrop />
      <svg data-sway className={styles.thread} viewBox="0 0 1400 300" preserveAspectRatio="none" aria-hidden>
        <path data-thread d="M-20 70 C70 10 130 60 90 130 C60 180 10 150 40 100 C120 -20 420 260 700 150 C980 40 1260 270 1350 170 C1385 125 1330 80 1310 130 C1290 190 1370 230 1430 190" />
      </svg>

      <div data-row className={styles.top} aria-hidden>
        <span data-word="pull" className={styles.stitch}>
          <Letters text={t('hero.stitch')} />
        </span>
        <Resewn className={styles.flower} spec={{ kind: 'motif', motif: 'flower' }} threads={['3326', '743', '335', '3325']} />
        <span data-word="flip" className={styles.your}>
          <Letters text={t('hero.your')} />
        </span>
      </div>

      <div data-intro className={styles.intro}>
        <p>{t('hero.intro')}</p>
        <ButtonLink size="large" href="/studio">{t('common.designCard')}</ButtonLink>
      </div>

      <ul data-pile className={styles.pile} aria-label={t('hero.pileLabel')}>
        {pile.map((card) => (
          <HeroCard key={card.idea.id} {...card} />
        ))}
      </ul>

      <div data-row className={styles.bottom} aria-hidden>
        <Resewn
          className={styles.words}
          spec={{ kind: 'text', text: t('hero.words'), alphabet: 'loveLetter', height: 26 }}
          threads={['321', '740', '335', '336']}
        />
        <span data-word="pull" className={styles.onto}>
          <Letters text={t('hero.onto')} />
        </span>
        <span data-photo className={styles.photo}>
          <Letters text={t('hero.photo')} />
          <span className={styles.photoFill}>{t('hero.photo')}</span>
        </span>
      </div>

      <div className={styles.motifs} aria-hidden>
        <Resewn className={styles.bow} spec={{ kind: 'motif', motif: 'bow' }} threads={['335', '3325', '321']} />
        <Resewn className={styles.star} spec={{ kind: 'motif', motif: 'star' }} threads={['743', '740', '3326']} />
        <Resewn className={styles.cherries} spec={{ kind: 'motif', motif: 'cherries' }} threads={['321', '336', '335']} />
        <Resewn className={styles.sparkle} spec={{ kind: 'motif', motif: 'sparkle' }} threads={['3325', '743', '321']} />
      </div>
    </section>
  );
}
