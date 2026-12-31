'use server';

import { refresh, updateTag } from 'next/cache';
import { SHARED_CARDS_TAG } from '@/features/explore/cachedCards';
import { deleteWaitingCard, moveCard } from '@/features/explore/sharedCards';
import { followLink } from '@/features/landing/followLink';
import { LANDING_POSTS_TAG, writePosts } from '@/features/landing/postStore';
import { parsePosts, type SocialPost } from '@/features/landing/posts';
import { endSession, isSignedIn } from '@/features/review/session';
import { parseShops, type Shop } from '@/features/shops/shopList';
import { SHOPS_TAG, writeShops } from '@/features/shops/shopStore';

/**
 * Anyone can send a request to an action, so each one checks who is asking.
 * False when that is not the owner, or no longer. Then the page asks for the password again.
 */
async function change(tag: string, work: () => Promise<void>) {
  const allowed = await isSignedIn();
  if (allowed) {
    await work();
    updateTag(tag);
  }
  refresh();
  return allowed;
}

export const approve = async (id: string) => change(SHARED_CARDS_TAG, () => moveCard(id, 'shown'));
export const takeDown = async (id: string) => change(SHARED_CARDS_TAG, () => moveCard(id, 'waiting'));
export const remove = async (id: string) => change(SHARED_CARDS_TAG, () => deleteWaitingCard(id));

/** The posts on the landing page, all of them in their order. */
export async function savePosts(posts: SocialPost[]) {
  const whole = parsePosts(posts);
  return whole !== null && change(LANDING_POSTS_TAG, () => writePosts(whole));
}

/** The shops on the landing page and the Shops page, all of them in their order. */
export async function saveShops(shops: Shop[]) {
  const whole = parseShops(shops);
  return whole !== null && change(SHOPS_TAG, () => writeShops(whole));
}

/** The address of the post behind a short link. Null when there is none. */
export const findPost = async (link: string) => ((await isSignedIn()) ? followLink(String(link)) : null);

export async function signOut() {
  await endSession();
  refresh();
}
