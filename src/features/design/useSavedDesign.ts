'use client';

import { useLocale, type Locale } from 'next-intl';
import { useEffect, useState } from 'react';
import { routing } from '@/i18n/routing';
import { ideasFor } from './ideas';
import { useDesign } from './store';
import type { Design } from './types';

const contentOf = ({ card, photo, patterns }: Design) => JSON.stringify([card, photo, patterns]);

/** The starting card follows the language until someone changes it. */
function translateStart(locale: Locale) {
  const current = contentOf(useDesign.getState());
  const isUntouched = routing.locales.some((other) => contentOf(ideasFor(other)[0].design) === current);
  const start = ideasFor(locale)[0].design;
  if (isUntouched && contentOf(start) !== current) useDesign.setState({ ...start, past: [], selection: null, sewn: {} });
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
