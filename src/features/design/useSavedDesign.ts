'use client';

import { useLocale, type Locale } from 'next-intl';
import { useEffect, useState } from 'react';
import { ideasFor } from './ideas';
import { useDesign } from './store';
import { isSameContent, isStartingCard } from './untouched';

/** The starting card follows the language until someone changes it or starts sewing. */
function translateStart(locale: Locale) {
  const current = useDesign.getState();
  const start = ideasFor(locale)[0].design;
  if (isStartingCard(current) && !isSameContent(start, current)) useDesign.setState({ ...start, past: [], selection: null, sewn: {} });
}

/** Reads the design stored in this browser. Returns true once it is ready. */
export function useSavedDesign() {
  const locale = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void Promise.resolve(useDesign.persist.hasHydrated() || useDesign.persist.rehydrate()).then(() => {
      translateStart(locale);
      setReady(true);
    });
  }, [locale]);
  return ready;
}
