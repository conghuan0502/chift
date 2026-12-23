'use client';

import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { IDEAS } from './ideas';
import type { CardSettings, Design, Pattern, Photo, Selection } from './types';

const HISTORY_LIMIT = 40;

/** The part of the design a step changed. */
export type Change = 'card' | 'photo' | 'stitches' | 'several';

interface DesignState extends Design {
  past: Design[];
  /** Undone designs, the next one to redo last. */
  future: Design[];
  /** The design that was left by the last undo or redo. Any other design makes `future` out of date. */
  futureFrom: Design | null;
  selection: Selection;
  /** False when the browser refused to store the design. */
  saved: boolean;
  /** Half stitches sewn, by pattern id. */
  sewn: Record<string, number>;

  select: (selection: Selection) => void;
  /** Remember the current design, so the changes that follow can be undone. */
  checkpoint: () => void;
  /** Both return what changed, or null when there was nothing to do. */
  undo: () => Change | null;
  redo: () => Change | null;
  load: (design: Design) => void;
  setCard: (card: Partial<CardSettings>) => void;
  setPhoto: (photo: Photo | null) => void;
  patchPhoto: (patch: Partial<Photo>) => void;
  addPattern: (pattern: Omit<Pattern, 'id'>) => void;
  patchPattern: (id: string, patch: Partial<Omit<Pattern, 'id'>>) => void;
  removePattern: (id: string) => void;
  setSewn: (id: string, count: number) => void;
}

const designOf = ({ card, photo, patterns }: Design): Design => ({ card, photo, patterns });

const isSame = (a: Design, b: Design) => a.card === b.card && a.photo === b.photo && a.patterns === b.patterns;

function changeBetween(a: Design, b: Design): Change {
  const changed: Change[] = [];
  if (a.card !== b.card) changed.push('card');
  if (a.photo !== b.photo) changed.push('photo');
  if (a.patterns !== b.patterns) changed.push('stitches');
  return changed.length === 1 ? changed[0] : 'several';
}

/** Something stays selected while it is still on the card. */
const keepSelection = (selection: Selection, { photo, patterns }: Design): Selection =>
  (selection === 'photo' ? photo : patterns.some((p) => p.id === selection)) ? selection : null;

/** False when every remembered design is the one on screen, as after touching a slider without moving it. */
export const canUndo = (state: DesignState) => state.past.some((design) => !isSame(design, state));
export const canRedo = (state: DesignState) => state.future.length > 0 && state.futureFrom !== null && isSame(state.futureFrom, state);

type SavedDesign = Pick<DesignState, 'card' | 'photo' | 'patterns' | 'sewn'>;

/** Milliseconds without a change before the design is stored. A drag changes it many times a second. */
const SAVE_AFTER = 300;

let unsaved: { key: string; value: StorageValue<SavedDesign> } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Stores the latest design, and reports a full disk instead of breaking the page. */
function saveNow() {
  clearTimeout(timer);
  if (!unsaved) return;
  const { key, value } = unsaved;
  unsaved = null;
  let saved = true;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    saved = false;
  }
  if (useDesign.getState().saved !== saved) useDesign.setState({ saved });
}

const patientStorage: PersistStorage<SavedDesign> = {
  getItem(key) {
    saveNow();
    const text = localStorage.getItem(key);
    return text ? (JSON.parse(text) as StorageValue<SavedDesign>) : null;
  },
  removeItem(key) {
    unsaved = null;
    localStorage.removeItem(key);
  },
  setItem(key, value) {
    unsaved = { key, value };
    clearTimeout(timer);
    timer = setTimeout(saveNow, SAVE_AFTER);
  },
};

// The page can be closed or put away before the time is up.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => document.hidden && saveNow());
}

export const useDesign = create<DesignState>()(
  persist(
    (set, get) => ({
      ...IDEAS[0].design,
      past: [],
      future: [],
      futureFrom: null,
      selection: null,
      saved: true,
      sewn: {},

      select: (selection) => set({ selection }),
      checkpoint: () => {
        const { past } = get();
        const last = past.at(-1);
        if (!last || !isSame(last, get())) set({ past: [...past, designOf(get())].slice(-HISTORY_LIMIT) });
      },
      undo: () => {
        // Checkpoints without a change behind them are not worth a step.
        const past = [...get().past];
        let previous = past.pop();
        while (previous && isSame(previous, get())) previous = past.pop();
        if (!previous) {
          set({ past });
          return null;
        }
        const state = get();
        const current = designOf(state);
        set({
          ...previous,
          past,
          future: [...(canRedo(state) ? state.future : []), current],
          futureFrom: previous,
          selection: keepSelection(state.selection, previous),
        });
        return changeBetween(current, previous);
      },
      redo: () => {
        const state = get();
        if (!canRedo(state)) return null;
        const future = [...state.future];
        const next = future.pop()!;
        const current = designOf(state);
        set({
          ...next,
          past: [...state.past, current].slice(-HISTORY_LIMIT),
          future,
          futureFrom: next,
          selection: keepSelection(state.selection, next),
        });
        return changeBetween(current, next);
      },
      load: (design) => {
        get().checkpoint();
        set({ ...designOf(design), selection: null, sewn: {} });
      },
      setCard: (card) => {
        get().checkpoint();
        set({ card: { ...get().card, ...card } });
      },
      setPhoto: (photo) => {
        get().checkpoint();
        set({ photo, selection: photo ? 'photo' : null });
      },
      patchPhoto: (patch) => {
        const { photo } = get();
        if (photo) set({ photo: { ...photo, ...patch } });
      },
      addPattern: (pattern) => {
        get().checkpoint();
        const id = crypto.randomUUID();
        set({ patterns: [...get().patterns, { ...pattern, id }], selection: id });
      },
      patchPattern: (id, patch) => {
        const patterns = get().patterns.map((p) => (p.id === id ? { ...p, ...patch } : p));
        // A new chart has a new sewing order, so its progress starts over.
        const sewn = patch.spec ? { ...get().sewn, [id]: 0 } : get().sewn;
        set({ patterns, sewn });
      },
      removePattern: (id) => {
        get().checkpoint();
        set({ patterns: get().patterns.filter((p) => p.id !== id), selection: null });
      },
      setSewn: (id, count) => set({ sewn: { ...get().sewn, [id]: count } }),
    }),
    {
      name: 'chift-design',
      version: 1,
      storage: patientStorage,
      partialize: ({ card, photo, patterns, sewn }) => ({ card, photo, patterns, sewn }),
      // The server cannot see saved work, so it is read after the first render.
      skipHydration: true,
    },
  ),
);

/** The design itself, without the editor state around it. */
export const useDesignValue = (): Design => useDesign(useShallow(designOf));
