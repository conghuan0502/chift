'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { HEART_BOX, HEART_LEGS } from '@/features/explore/heart';
import styles from './Maker.module.css';
import { StitchedEdge } from './StitchedEdge';
import { ThanksDialog } from './ThanksDialog';
import { ThreadsLink } from './ThreadsLink';
import { THREADS_PROFILE } from './threadsProfile';
import { useMakerMotion } from './useMakerMotion';

const HEART = HEART_LEGS.join('');

/** Who made this, where to find them, and a button to support them with a thank you. */
export function Maker() {
  const t = useTranslations('maker');
  const [open, setOpen] = useState(false);
  const section = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useMakerMotion(section);
  return (
    <section ref={section} id="maker" className={styles.section} aria-labelledby="maker-title">
      <div data-maker="card" className={styles.card}>
        <StitchedEdge radius={14} className={styles.edge} needle />
        <div data-maker="portrait" className={styles.portrait}>
          <Image data-maker="picture" src={THREADS_PROFILE.avatar} alt={t('avatar')} width={400} height={400} sizes="160px" />
        </div>
        <div data-maker="text" className={styles.text}>
          <h2 id="maker-title">{t('title')}</h2>
          <ThreadsLink />
        </div>
        <Button ref={button} data-maker="button" look="light" className={styles.button} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <StitchedEdge radius={5} className={styles.buttonEdge} />
          <svg data-maker="button-heart" className={styles.buttonHeart} viewBox={HEART_BOX} fill="none" stroke="currentColor" strokeWidth="0.36" strokeLinecap="round" aria-hidden>
            <path d={HEART} />
          </svg>
          {t('support')}
        </Button>
      </div>
      {open && <ThanksDialog origin={button} onClose={() => setOpen(false)} />}
    </section>
  );
}
