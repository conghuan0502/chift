'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { Flip } from '@/lib/gsapPlugins/flip';
import { Flag } from './Flag';
import type { ShownShop } from './shop';
import { ShopCard } from './ShopCard';
import styles from './ShopsPage.module.css';
import { SoonCard } from './SoonCard';
import { useShopsMotion } from './useShopsMotion';

/** Every shop, all together or those of one country. After them a place for each one that is still to come. */
export function ShopsPage({ shops, soon }: { shops: ShownShop[]; soon: number }) {
  const t = useTranslations('shops');
  const [country, setCountry] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  /** Where the cards were before another country was picked. */
  const before = useRef<Flip.FlipState | null>(null);
  const settle = useShopsMotion(root);
  const shown = shops.filter((shop) => !country || shop.country === country);

  const pick = (next: string | null) => {
    if (next === country) return;
    settle.current();
    before.current = canAnimate() ? Flip.getState(root.current!.querySelectorAll('[data-shop-place]')) : null;
    setCountry(next);
  };

  useGSAP(
    () => {
      if (!before.current) return;
      Flip.from(before.current, {
        targets: gsap.utils.toArray<HTMLElement>('[data-shop-place]'),
        duration: 0.6,
        ease: 'power3.inOut',
        onEnter: (cards) => gsap.fromTo(cards, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, delay: 0.15, clearProps: 'transform,opacity' }),
      });
      before.current = null;
    },
    { dependencies: [country], scope: root, revertOnUpdate: true },
  );

  /** One shop of every country, in the order of the shops. */
  const countries = shops.filter((shop, i) => shops.findIndex((other) => other.country === shop.country) === i);
  const choices = [null, ...countries];

  return (
    <div ref={root} className={styles.page}>
      <div className={styles.top}>
        <h1>{t('pageTitle')}</h1>
        <p>{t('pageLead')}</p>
      </div>

      {!shops.length && !soon && <p className={styles.none}>{t('none')}</p>}
      {countries.length > 1 && (
        <div role="group" aria-label={t('where')} className={styles.countries}>
          {choices.map((choice) => (
            <button key={choice?.country ?? 'all'} type="button" aria-pressed={(choice?.country ?? null) === country} onClick={() => pick(choice?.country ?? null)}>
              {choice && <Flag country={choice.country} className={styles.flag} />}
              <span className="sewn">{choice?.countryName ?? t('everywhere')}</span>
            </button>
          ))}
        </div>
      )}
      <p role="status" className="visually-hidden">
        {t('count', { count: shown.length })}
      </p>

      {/* Hidden and not taken out, or Instagram has to load again when they come back. */}
      <ul className={styles.shops}>
        {shops.map((shop) => (
          <li key={shop.instagram} data-shop-place hidden={!shown.includes(shop)}>
            <ShopCard shop={shop} />
          </li>
        ))}
        {Array.from({ length: soon }, (_, i) => (
          <li key={i} data-shop-place hidden={country !== null}>
            <SoonCard />
          </li>
        ))}
      </ul>
    </div>
  );
}
