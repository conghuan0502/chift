'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { ButtonLink } from '@/components/Button';
import { InstagramIcon, ThreadsIcon, TikTokIcon, WebsiteIcon } from '@/components/icons';
import { Flag } from './Flag';
import styles from './ShopCard.module.css';
import { linksOf, type ShownShop } from './shop';
import { ShopFrame } from './ShopFrame';

const ICONS = { Instagram: InstagramIcon, TikTok: TikTokIcon, Threads: ThreadsIcon, Website: WebsiteIcon };

/** A shop: its Instagram, where it is, what it makes, and the ways to get there. */
export function ShopCard({ shop }: { shop: ShownShop }) {
  const id = useId();
  const t = useTranslations('shops');
  return (
    <article data-shop-card className={styles.card} aria-labelledby={id}>
      <ShopFrame key={shop.instagram} instagram={shop.instagram} name={shop.name} />
      <div className={styles.about}>
        <div className={styles.who}>
          <Flag country={shop.country} />
          <div>
            <h3 id={id}>{shop.name}</h3>
            {shop.place && <p className={styles.place}>{t('based', { place: shop.place })}</p>}
          </div>
        </div>
        <p>{shop.note}</p>
        <div className={styles.links}>
          {linksOf(shop).map(({ platform, href }) => {
            const Icon = ICONS[platform];
            return (
              <ButtonLink
                key={platform}
                look={platform === 'Instagram' ? 'solid' : 'outline'}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={platform === 'Website' ? t('website', { name: shop.name }) : t('open', { name: shop.name, platform })}
                className={styles.link}
              >
                <Icon />
                {platform}
              </ButtonLink>
            );
          })}
        </div>
      </div>
    </article>
  );
}
