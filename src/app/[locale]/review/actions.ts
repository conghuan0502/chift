'use server';

import { refresh, updateTag } from 'next/cache';
import { SHARED_CARDS_TAG } from '@/features/explore/cachedCards';
import { deleteWaitingCard, moveCard } from '@/features/explore/sharedCards';
import { endSession, isSignedIn } from '@/features/review/session';

/** Anyone can send a request to an action, so each one checks who is asking. */
async function change(work: () => Promise<void>) {
  if (!(await isSignedIn())) return refresh();
  await work();
  updateTag(SHARED_CARDS_TAG);
  refresh();
}

export const approve = async (id: string) => change(() => moveCard(id, 'shown'));
export const takeDown = async (id: string) => change(() => moveCard(id, 'waiting'));
export const remove = async (id: string) => change(() => deleteWaitingCard(id));

export async function signOut() {
  await endSession();
  refresh();
}
