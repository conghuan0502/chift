import type { Design, Selection } from '@/features/design/types';
import { hasSampleText } from '@/features/design/untouched';
import type { Problem } from '@/features/studio/checks';

/** The photo comes first, because words are placed over it. */
export const TOUR_STEPS = ['photo', 'words', 'layout', 'start'] as const;
export type TourStep = (typeof TOUR_STEPS)[number];

/** What the steps are judged by. The photo and the words are read from the card, so undoing them also takes back the tick. */
export interface TourFacts {
  design: Design;
  /** What is wrong with exactly this design. */
  problems: Problem[];
  /** Someone put a piece somewhere else, or gave it another size. */
  moved: boolean;
}

/** Words that still say what came with the ready-made card. */
export const sampleWordsIn = ({ patterns }: Design) => patterns.filter(hasSampleText);

const piecesWith = (kind: 'noWords' | 'offCard', problems: Problem[]) => problems.flatMap((problem) => (problem.kind === kind ? problem.pattern : []));

/** The steps that are finished. The last one never is, because it leads to the guide, which ends the tour. */
export function finishedSteps({ design, problems, moved }: TourFacts): TourStep[] {
  const isDone: Record<TourStep, boolean> = {
    // A card without a photo is a choice too.
    photo: !design.photo?.sample,
    words: design.patterns.length > 0 && !sampleWordsIn(design).length && !piecesWith('noWords', problems).length,
    layout: moved && !piecesWith('offCard', problems).length,
    start: false,
  };
  return TOUR_STEPS.filter((step) => isDone[step]);
}

/** Without anything to stitch there is no card to go on with, so that cannot be skipped. */
export const canSkip = (step: TourStep, { patterns }: Design) => step !== 'start' && (step !== 'words' || patterns.length > 0);

/** The first step that is neither finished nor skipped. */
export function currentStep(facts: TourFacts, skipped: TourStep[]): TourStep {
  const finished = finishedSteps(facts);
  return TOUR_STEPS.find((step) => !finished.includes(step) && !(skipped.includes(step) && canSkip(step, facts.design))) ?? 'start';
}

/** What a step is about right now, and the things on the card it talks about. */
export interface Advice {
  about: 'photo' | 'sampleWords' | 'blankWords' | 'nothing' | 'offCard' | 'layout' | 'start';
  /** "photo", or the ids of patterns. */
  pieces: NonNullable<Selection>[];
}

export function adviceFor(step: TourStep, { design, problems }: TourFacts): Advice {
  const ids = (pieces: { id: string }[]) => pieces.map(({ id }) => id);
  if (step === 'photo') return { about: 'photo', pieces: ['photo'] };
  if (step === 'words') {
    if (!design.patterns.length) return { about: 'nothing', pieces: [] };
    const samples = sampleWordsIn(design);
    return samples.length ? { about: 'sampleWords', pieces: ids(samples) } : { about: 'blankWords', pieces: ids(piecesWith('noWords', problems)) };
  }
  if (step === 'layout') {
    const off = piecesWith('offCard', problems);
    if (off.length) return { about: 'offCard', pieces: ids(off) };
    // One is enough to try it on.
    return { about: 'layout', pieces: design.patterns.length ? ids(design.patterns.slice(0, 1)) : design.photo ? ['photo'] : [] };
  }
  return { about: 'start', pieces: [] };
}

/**
 * True when someone moved, turned or resized a piece. Other changes also shift pieces, like new letters,
 * another crop or a new card size, but those change something else at the same time.
 */
export function isMoved(before: Design, after: Design) {
  if (before.card !== after.card) return false;
  const [a, b] = [before.photo, after.photo];
  if (a && b && a.src === b.src && a.crop === b.crop && a.frame === b.frame && (a.x !== b.x || a.y !== b.y || a.width !== b.width)) return true;
  if (before.patterns === after.patterns) return false;
  return after.patterns.some((now) => {
    const then = before.patterns.find((p) => p.id === now.id);
    if (!then || then === now || then.spec !== now.spec) return false;
    return then.x !== now.x || then.y !== now.y || then.cell !== now.cell || (then.angle ?? 0) !== (now.angle ?? 0);
  });
}
