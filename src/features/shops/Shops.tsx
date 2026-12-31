'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { ButtonLink } from '@/components/Button';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { Awning } from './Awning';
import type { ShownShop } from './shop';
import { ShopCard } from './ShopCard';
import { openAwning } from './awningMotion';
import styles from './Shops.module.css';
import { SoonCard } from './SoonCard';
import { useShopsMotion } from './useShopsMotion';

const SHOWN = 4;

/** For people who like the cards but not the sewing: a few shops that do it for them, and the way to all of them. */
export function Shops({ shops, soon }: { shops: ShownShop[]; soon: number }) {
  const t = useTranslations('shops');
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => openAwning(root.current!));
    },
    { scope: root },
  );
  useShopsMotion(root);

  const cards = [...shops, ...Array<null>(soon).fill(null)].slice(0, SHOWN);

  return (
    <section ref={root} id="shops" className={styles.section} aria-labelledby="shops-title">
      <Awning />
      <div className={styles.top}>
        <h2 data-rise id="shops-title">{t('title')}</h2>
        <p data-rise>{t('lead')}</p>
        <div data-rise>
          <ButtonLink size="large" href="/shops">
            {t('all', { count: shops.length })}
          </ButtonLink>
        </div>
      </div>
      <ul className={styles.shops}>
        {cards.map((shop, i) => (
          <li key={shop?.instagram ?? i} data-shop-drift={i % 2 ? true : undefined}>
            {shop ? <ShopCard shop={shop} /> : <SoonCard />}
          </li>
        ))}
      </ul>
    </section>
  );
}
