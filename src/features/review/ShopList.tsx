'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { saveShops } from '@/app/[locale]/review/actions';
import { Button, IconButton } from '@/components/Button';
import { Tick } from '@/components/fields';
import { BackIcon, ForwardIcon, PencilIcon, PlusIcon, RemoveIcon } from '@/components/icons';
import type { Country } from '@/features/shops/countries';
import { ShopCard } from '@/features/shops/ShopCard';
import { SoonCard } from '@/features/shops/SoonCard';
import { MOST_SHOPS, type Shop, showShop } from '@/features/shops/shopList';
import { Link } from '@/i18n/navigation';
import { ShopForm } from './ShopForm';
import styles from './ShopList.module.css';
import { moved, useSavedList } from './useSavedList';

interface ShopListProps {
  saved: Shop[];
  /** The names of all countries, in the language of the page. */
  countries: Record<Country, string>;
}

/** The shops on the landing page and the Shops page, each as people see it. */
export function ShopList({ saved, countries }: ShopListProps) {
  const t = useTranslations('review');
  const locale = useLocale();
  const [shops, save] = useSavedList(saved, saveShops);
  /** The shop in the form: one that is there already, or a new one. */
  const [open, setOpen] = useState<Shop | 'new' | null>(null);

  const move = (from: number, to: number) => save(moved(shops, from, to), t('shopMoved', { place: to + 1, count: shops.length }), shops);

  const setSoon = (shop: Shop, soon: boolean) =>
    save(shops.map((other) => (other === shop ? { ...shop, soon } : other)), t(soon ? 'shopIsSoon' : 'shopIsOpen', { name: shop.name }), shops);

  const finish = (shop: Shop) => {
    if (open === 'new') save([...shops, shop], t('shopAdded', { name: shop.name }), shops);
    else save(shops.map((other) => (other === open ? shop : other)), t('shopChanged', { name: shop.name }), shops);
  };

  return (
    <>
      <div className={styles.top}>
        {shops.length < MOST_SHOPS ? (
          <Button look="solid" onClick={() => setOpen('new')}>
            <PlusIcon />
            {t('addShop')}
          </Button>
        ) : (
          <p>{t('shopsFull', { count: MOST_SHOPS })}</p>
        )}
        {shops.length > 0 && <Link href="/shops">{t('seeShops')}</Link>}
      </div>

      {!shops.length && <p className={styles.none}>{t('shopsNone')}</p>}
      <ol className={styles.shops}>
        {shops.map((shop, i) => (
          <li key={shop.instagram}>
            {shop.soon ? <SoonCard name={shop.name} /> : <ShopCard shop={showShop(shop, locale, countries)} />}
            <div className={styles.actions} role="group" aria-label={shop.name}>
              {/* Not disabled at the ends, or a shop that gets there takes the focus of the keyboard away. */}
              <IconButton label={t('earlier')} aria-disabled={!i || undefined} onClick={() => i && move(i, i - 1)}>
                <BackIcon />
              </IconButton>
              <IconButton label={t('later')} aria-disabled={i === shops.length - 1 || undefined} onClick={() => i < shops.length - 1 && move(i, i + 1)}>
                <ForwardIcon />
              </IconButton>
              <IconButton label={t('editShop')} onClick={() => setOpen(shop)}>
                <PencilIcon />
              </IconButton>
              <IconButton label={t('removeShop')} onClick={() => save(shops.filter((other) => other !== shop), t('shopRemoved', { name: shop.name }), shops)}>
                <RemoveIcon />
              </IconButton>
              <Tick checked={shop.soon} onChange={(soon) => setSoon(shop, soon)}>
                {t('shopSoon')}
              </Tick>
            </div>
          </li>
        ))}
      </ol>

      {open && (
        <ShopForm shop={open === 'new' ? null : open} others={shops.filter((shop) => shop !== open)} countries={countries} onDone={finish} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
