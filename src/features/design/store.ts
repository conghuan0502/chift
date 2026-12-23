'use client';

import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { IDEAS } from './ideas';
import type { CardSettings, Design, Pattern, Photo, Selection } from './types';
import { isStartingCard } from './untouched';

const HISTORY_LIMIT = 40;

/** The part of the design a step changed. */
export type Change = 'card' | 'photo' | 'stitches' | 'several';

/** A design to go back to, with how far it was sewn when it was left. */
interface Step extends Design {
  sewn: Record<string, number>;
  made: string[];
  /** Between this design and the next one a whole other card was loaded. */
  replaced?: boolean;
}

interface DesignState extends Design {
  past: Step[];
  /** Undone designs, the next one to redo last. */
  future: Step[];
  /** The design that was left by the last undo or redo. Any other design makes `future` out of date. */
  futureFrom: Design | null;
  selection: Selection;
  /** False when the browser refused to store the design. */
  saved: boolean;
  /** True from a change until it is stored. */
  saving: boolean;
  /** Half stitches sewn, by pattern id. */
  sewn: Record<string, number>;
  /** What was ticked off in the guide: steps, and the things to do within them. */
  made: string[];

  select: (selection: Selection) => void;
  /** Remember the current design, so the changes that follow can be undone. */
  checkpoint: () => void;
  /** Both return what changed, or null when there was nothing to do. */
  undo: () => Change | null;
  redo: () => Change | null;
  load: (design: Design) => void;
  /** Opens a card in place of the starting one, which nobody chose. There is nothing to undo then. */
  open: (design: Design) => void;
  setCard: (card: Partial<CardSettings>) => void;
  setPhoto: (photo: Photo | null) => void;
  patchPhoto: (patch: Partial<Photo>) => void;
  addPattern: (pattern: Omit<Pattern, 'id'>) => void;
  patchPattern: (id: string, patch: Partial<Omit<Pattern, 'id'>>) => void;
  removePattern: (id: string) => void;
  setSewn: (id: string, count: number) => void;
  setMade: (id: string, isMade: boolean) => void;
}

const designOf = ({ card, photo, patterns }: Design): Design => ({ card, photo, patterns });

/** True for the same content, also when it was put together again. Something left out equals undefined. */
function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const [one, other] = [a, b] as Record<string, unknown>[];
  return Object.keys({ ...one, ...other }).every((key) => isEqual(one[key], other[key]));
}

const isSame = (a: Design, b: Design) => isEqual(designOf(a), designOf(b));

/** False after any change, also one that was changed back by hand. */
const isUnchanged = (a: Design, b: Design) => a.card === b.card && a.photo === b.photo && a.patterns === b.patterns;

const stepOf = (state: DesignState, replaced?: boolean): Step => ({ ...designOf(state), sewn: state.sewn, made: state.made, replaced });

/**
 * The sewing that belongs to a design on its way back. New words start over, so the old ones get
 * their progress back. Pieces that stayed the same keep what was sewn since.
 */
function sewnAfter({ patterns, sewn }: DesignState, step: Step) {
  if (step.replaced) return step.sewn;
  const next = { ...sewn };
  for (const { id, spec } of step.patterns) {
    const current = patterns.find((p) => p.id === id);
    if (!current || !isEqual(current.spec, spec)) next[id] = step.sewn[id] ?? 0;
  }
  return next;
}

/** Another card has its own steps in the guide. Changes to this one keep what was done. */
const madeAfter = ({ made }: DesignState, step: Step) => (step.replaced ? step.made : made);

function changeBetween(a: Design, b: Design): Change {
  const changed: Change[] = [];
  if (!isEqual(a.card, b.card)) changed.push('card');
  if (!isEqual(a.photo, b.photo)) changed.push('photo');
  if (!isEqual(a.patterns, b.patterns)) changed.push('stitches');
  return changed.length === 1 ? changed[0] : 'several';
}

/** Something stays selected while it is still on the card. */
const keepSelection = (selection: Selection, { photo, patterns }: Design): Selection =>
  (selection === 'photo' ? photo : patterns.some((p) => p.id === selection)) ? selection : null;

/** False when every remembered design is the one on screen, as after touching a slider without moving it. */
export const canUndo = (state: DesignState) => state.past.some((design) => !isSame(design, state));
export const canRedo = (state: DesignState) => state.future.length > 0 && state.futureFrom !== null && isUnchanged(state.futureFrom, state);

type SavedDesign = Pick<DesignState, 'card' | 'photo' | 'patterns' | 'sewn' | 'made'>;

const savedPart = ({ card, photo, patterns, sewn, made }: DesignState): SavedDesign => ({ card, photo, patterns, sewn, made });

/** Milliseconds without a change before the design is stored. A drag changes it many times a second. */
const SAVE_AFTER = 300;

let unsaved: { key: string; value: StorageValue<SavedDesign> } | null = null;
/** What was stored last, or is about to be. */
let latest: SavedDesign | null = null;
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
  useDesign.setState({ saved, saving: false });
}

const patientStorage: PersistStorage<SavedDesign> = {
  getItem(key) {
    saveNow();
    const text = localStorage.getItem(key);
    const value = text ? (JSON.parse(text) as StorageValue<SavedDesign>) : null;
    if (value) latest = value.state;
    return value;
  },
  removeItem(key) {
    unsaved = null;
    localStorage.removeItem(key);
  },
  setItem(key, value) {
    // Called for every change of the editor. Selecting something is not worth storing.
    const { state } = value;
    if (latest && (Object.keys(state) as (keyof SavedDesign)[]).every((part) => state[part] === latest![part])) return;
    latest = state;
    unsaved = { key, value };
    clearTimeout(timer);
    timer = setTimeout(saveNow, SAVE_AFTER);
    if (!useDesign.getState().saving) useDesign.setState({ saving: true });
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
      saving: false,
      sewn: {},
      made: [],

      select: (selection) => set({ selection }),
      checkpoint: () => {
        const { past } = get();
        const last = past.at(-1);
        // The same design again only brings its sewing up to date.
        const earlier = last && !last.replaced && isSame(last, get()) ? past.slice(0, -1) : past;
        set({ past: [...earlier, stepOf(get())].slice(-HISTORY_LIMIT) });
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
        const current = stepOf(state, previous.replaced);
        const design = designOf(previous);
        set({
          ...design,
          sewn: sewnAfter(state, previous),
          made: madeAfter(state, previous),
          past,
          future: [...(canRedo(state) ? state.future : []), current],
          futureFrom: design,
          selection: keepSelection(state.selection, previous),
        });
        return changeBetween(current, previous);
      },
      redo: () => {
        const state = get();
        if (!canRedo(state)) return null;
        const future = [...state.future];
        const next = future.pop()!;
        const current = stepOf(state, next.replaced);
        const design = designOf(next);
        set({
          ...design,
          sewn: sewnAfter(state, next),
          made: madeAfter(state, next),
          past: [...state.past, current].slice(-HISTORY_LIMIT),
          future,
          futureFrom: design,
          selection: keepSelection(state.selection, next),
        });
        return changeBetween(current, next);
      },
      load: (design) => {
        get().checkpoint();
        const past = [...get().past];
        past.push({ ...past.pop()!, replaced: true });
        set({ ...designOf(design), past, selection: null, sewn: {}, made: [] });
      },
      open: (design) => {
        if (canUndo(get()) || !isStartingCard(get())) get().load(design);
        else set({ ...designOf(design), past: [], selection: null, sewn: {}, made: [] });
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
      setMade: (id, isMade) => {
        const { made } = get();
        if (made.includes(id) !== isMade) set({ made: isMade ? [...made, id] : made.filter((other) => other !== id) });
      },
    }),
    {
      name: 'chift-design',
      version: 1,
      storage: patientStorage,
      partialize: savedPart,
      // The server cannot see saved work, so it is read after the first render.
      skipHydration: true,
    },
  ),
);

latest = savedPart(useDesign.getState());

/** The design itself, without the editor state around it. */
export const useDesignValue = (): Design => useDesign(useShallow(designOf));
