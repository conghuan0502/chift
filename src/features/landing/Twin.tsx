'use client';

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ButtonLink } from '@/components/Button';
import { StitchedEdge } from '@/components/StitchedEdge';
import styles from './Twin.module.css';

/** A site by somebody else that also makes cross stitch patterns. It is in Vietnamese only. */
const TWIN_SITE = 'https://sites.google.com/view/livininart95/cross-stitch-app';

/** Who made the other site, on Instagram. */
const TWIN_MAKER = 'trinhviethung_';

/** Thousands of stitches, which nobody has to download before they get here. */
const TwinScene = dynamic(
  async () => {
    const [{ TwinScene }, { planHeroes }] = await Promise.all([import('./TwinScene'), import('./twinHeroes')]);
    await planHeroes();
    return TwinScene;
  },
  { ssr: false },
);

/** The other site, presented by two heroes in a street who each point at the other one. */
export function Twin() {
  const t = useTranslations('twin');
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: '150%' },
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={section} id="twin" className={styles.section} aria-labelledby="twin-title">
      <div data-twin="card" className={styles.card}>
        <div className={styles.words}>
          <h2 data-twin="title" id="twin-title">{t('title')}</h2>
          <p data-twin="lead">{t('lead')}</p>
          <p data-twin="maker" className={styles.maker}>
            {t('madeBy')}{' '}
            <a href={`https://www.instagram.com/${TWIN_MAKER}/`} target="_blank" rel="noopener noreferrer" aria-label={`@${TWIN_MAKER}, Instagram`}>
              @{TWIN_MAKER}
            </a>
          </p>
          <div data-twin="link" className={styles.visit}>
            <ButtonLink look="light" size="large" href={TWIN_SITE} target="_blank" rel="noopener noreferrer" hrefLang="vi">
              {t('visit')}
            </ButtonLink>
          </div>
        </div>
        <div className={styles.scene}>
          <div data-twin="street" className={styles.street}>
            <Image data-twin="picture" src="/twin-street.webp" alt="" fill sizes="(max-width: 1750px) 100vw, 1680px" />
          </div>
          {near && <TwinScene section={section} />}
        </div>
        <StitchedEdge radius={14} />
      </div>
    </section>
  );
}
