'use client';

import { useEffect, useState } from 'react';
import { useDesign, useDesignValue } from '@/features/design/store';
import type { Design } from '@/features/design/types';
import type { Checked } from '@/features/studio/feedback';
import { type Advice, adviceFor, currentStep, finishedSteps, isMoved, type TourFacts, type TourStep } from './steps';
import { useTourState } from './store';

/** Milliseconds without a new letter before the words count as written. */
const DONE_TYPING = 1500;

const isTyping = () => document.activeElement?.matches('textarea, input:not([type="radio"], [type="range"], [type="file"])') ?? false;

const isSame = (a: Design, b: Design) => a.card === b.card && a.photo === b.photo && a.patterns === b.patterns;

/** The card as it was last left alone. No step moves on in the middle of a word or a drag. */
function useSettled(checked: Checked) {
  const [facts, setFacts] = useState<TourFacts | null>(null);
  useEffect(() => {
    const { design, problems } = checked;
    // Changed since it was checked, so another check is on its way.
    if (!design || !isSame(design, useDesign.getState())) return;
    const settle = () => setFacts({ design, problems, moved: useTourState.getState().moved });
    if (!isTyping()) {
      settle();
      return;
    }
    const timer = setTimeout(settle, DONE_TYPING);
    document.addEventListener('focusout', settle, { once: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener('focusout', settle);
    };
  }, [checked]);
  return facts;
}

export interface TourView extends Omit<Advice, 'about'> {
  /** Picked once someone has hold of a piece, so nothing else is pointed out. */
  about: Advice['about'] | 'picked';
  step: TourStep;
  finished: TourStep[];
  design: Design;
}

/** Where someone is with their first card. Nothing when the tour is not shown. */
export function useTour(isReady: boolean, checked: Checked): TourView | null {
  const status = useTourState((s) => s.status);
  const skipped = useTourState((s) => s.skipped);
  const moved = useTourState((s) => s.moved);
  const isPicked = useDesign((s) => s.selection !== null);
  const design = useDesignValue();
  const settled = useSettled(checked);
  const isShown = isReady && status === 'running';

  useEffect(() => {
    if (!isShown || moved) return;
    return useDesign.subscribe((state, before) => {
      if (isMoved(before, state)) useTourState.setState({ moved: true });
    });
  }, [isShown, moved]);

  if (!isShown) return null;
  const facts = settled ?? { design, problems: [], moved };
  const step = currentStep(facts, skipped);
  const view = { step, finished: finishedSteps(facts), design: facts.design };
  const advice = adviceFor(step, facts);
  return advice.about === 'layout' && isPicked ? { ...view, about: 'picked', pieces: [] } : { ...view, ...advice };
}
