'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { useDesign } from '@/features/design/store';
import { isUntouched } from '@/features/design/untouched';
import type { TourStep } from './steps';

interface TourState {
  /** New until the studio was opened once. Over when it was closed, finished or never needed. */
  status: 'new' | 'running' | 'over';
  skipped: TourStep[];
  moved: boolean;
  /** The two things that are pointed out only once. */
  undoShown: boolean;
  sewingShown: boolean;
}

const AT_THE_START = { skipped: [] as TourStep[], moved: false };

/** A browser that is full or keeps nothing only makes the tour forgetful. */
const quietStorage: StateStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  removeItem: (key) => localStorage.removeItem(key),
};

export const useTourState = create<TourState>()(
  persist((): TourState => ({ status: 'new', ...AT_THE_START, undoShown: false, sewingShown: false }), {
    name: 'chift-tour',
    version: 1,
    storage: createJSONStorage(() => quietStorage),
    // The server cannot see how far someone is.
    skipHydration: true,
  }),
);

/** Reads how far someone was. Does nothing the second time. */
export function recallTour() {
  if (!useTourState.persist.hasHydrated()) void useTourState.persist.rehydrate();
}

/** Starts the tour for a first card. Whoever already has a card of their own knows the way. */
export function meetTour() {
  recallTour();
  if (useTourState.getState().status === 'new') useTourState.setState({ status: isUntouched(useDesign.getState()) ? 'running' : 'over' });
}

/** Goes on where it was closed, or starts over once it was finished. */
export const showTour = () => useTourState.setState({ status: 'running' });
/** The same, for a button that goes away when it is pressed. The keyboard goes on in the tour. */
export function bringTourBack() {
  showTour();
  requestAnimationFrame(() => document.getElementById('tour')?.focus({ preventScroll: true }));
}
export const closeTour = () => useTourState.setState({ status: 'over' });
/** For another card, which has its own photo and words to change. */
export const restartSteps = () => useTourState.setState(AT_THE_START);

/** Opening the guide is the last step. Whoever comes to the guide first still gets the tour later. */
export function finishTour() {
  recallTour();
  if (useTourState.getState().status === 'running') useTourState.setState({ status: 'over', ...AT_THE_START });
}

export function skipStep(step: TourStep) {
  const { skipped } = useTourState.getState();
  if (!skipped.includes(step)) useTourState.setState({ skipped: [...skipped, step] });
}
