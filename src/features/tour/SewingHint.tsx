'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useDesign } from '@/features/design/store';
import { Hint } from './Hint';
import { useTourState } from './store';

const isFirstTime = () => !useTourState.getState().sewingShown && !Object.values(useDesign.getState().sewn).some((count) => count > 0);

/** Says once how watching and sewing go together, until Play was pressed. */
export function SewingHint({ playing }: { playing: boolean }) {
  const t = useTranslations('tour');
  const [isFirst] = useState(isFirstTime);
  const isShown = useTourState((s) => !s.sewingShown) && isFirst;

  useEffect(() => {
    if (playing) useTourState.setState({ sewingShown: true });
  }, [playing]);

  if (!isShown) return null;
  return <Hint points="down" text={t('sewing')} onClose={() => useTourState.setState({ sewingShown: true })} />;
}
