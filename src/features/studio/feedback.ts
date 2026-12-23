'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { dismiss, hasOffer, say } from '@/components/Notice';
import { patternName } from '@/features/design/names';
import { useDesign, useDesignValue } from '@/features/design/store';
import type { Design, Pattern } from '@/features/design/types';
import { putBack } from './actions';
import { findProblems, type Problem } from './checks';

/** The studio's changes that are answered with a message. What can be taken back says so right there. */
export function useFeedback() {
  const t = useTranslations();
  return useMemo(() => {
    /** Undoes or redoes, and says which part changed. False when there was nothing to do. */
    const step = (direction: 'undo' | 'redo') => {
      const change = useDesign.getState()[direction]();
      if (change) say({ text: t(`studio.${direction === 'undo' ? 'undone' : 'redone'}.${change}`) });
      return change !== null;
    };
    const sayUndoable = (text: string) => say({ text, action: { label: t('common.undo'), onAct: () => step('undo') } });
    return {
      step,
      sayUndoable,
      removePattern: (pattern: Pattern) => {
        useDesign.getState().removePattern(pattern.id);
        sayUndoable(t('studio.removed', { name: patternName(pattern, t) }));
      },
      /** True once the piece is back on the card. */
      putBack: async (pattern: Pattern) => {
        const name = patternName(pattern, t);
        const isBack = await putBack(pattern).catch(() => false);
        if (isBack) sayUndoable(t('studio.movedOn', { name }));
        else say({ text: t('studio.tooLarge', { name }) });
        return isBack;
      },
      removePhoto: () => {
        useDesign.getState().setPhoto(null);
        sayUndoable(t('studio.photoRemoved'));
      },
    };
  }, [t]);
}

/** Takes an offer to undo away after another change, because it would then undo the wrong one. */
export function useFreshOffers() {
  useEffect(
    () =>
      useDesign.subscribe((state, before) => {
        const isChanged = state.card !== before.card || state.photo !== before.photo || state.patterns !== before.patterns;
        if (isChanged && hasOffer()) dismiss();
      }),
    [],
  );
}

/** Milliseconds without a change before the card is checked again. */
const CHECK_AFTER = 200;

/** A design with everything that is wrong with it. */
export interface Checked {
  /** Empty until the first check. */
  design: Design | null;
  problems: Problem[];
}

/** What is wrong with the card right now, so it is seen while it is easy to change. */
export function useProblems(): Checked {
  const design = useDesignValue();
  const [checked, setChecked] = useState<Checked>({ design: null, problems: [] });
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      findProblems(design).then(
        (problems) => current && setChecked({ design, problems }),
        () => {},
      );
    }, CHECK_AFTER);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [design]);
  return checked;
}
