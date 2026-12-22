'use client';

import { useTranslations } from 'next-intl';
import { type ExploreItem, isShared } from './items';

/** What a card is called: its own title, or who made it. */
export function useItemTitle() {
  const t = useTranslations();
  return (item: ExploreItem) => {
    if (!isShared(item)) return t(`ideas.items.${item.id}.title`);
    return item.name ? t('explore.madeBy', { name: item.name }) : t('explore.madeBySomeone');
  };
}
