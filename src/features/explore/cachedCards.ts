import { unstable_cache } from 'next/cache';
import { usesBlob } from '../../lib/blob.ts';
import { listSharedCards } from './sharedCards.ts';

export const SHARED_CARDS_TAG = 'shared-cards';

/*
 * Listing a Blob store is counted and limited, so the list is kept until the review page changes it.
 * On disk it is read each time, so that moving a folder by hand still works.
 */
export const exploreCards = usesBlob ? unstable_cache(listSharedCards, [SHARED_CARDS_TAG], { tags: [SHARED_CARDS_TAG] }) : listSharedCards;
