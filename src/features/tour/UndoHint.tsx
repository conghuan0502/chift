'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { hasOffer } from '@/components/Notice';
import { canUndo, useDesign } from '@/features/design/store';
import { Hint } from './Hint';
import { useTourState } from './store';

/** Milliseconds after a change, so it does not come up in the middle of one. */
const AFTER = 900;
const STAYS = 12_000;

/** Points to Undo once, after the first change to a first card. */
export function UndoHint() {
  const t = useTranslations('tour');
  const isRunning = useTourState((s) => s.status === 'running');
  const isWaiting = useTourState((s) => !s.undoShown) && isRunning;
  const box = useRef<HTMLDivElement>(null);
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    if (!isWaiting) return;
    let timer: ReturnType<typeof setTimeout>;
    let isHere = false;
    // Words that came along with a link are not a change someone made here.
    const arrive = () => {
      isHere = true;
    };
    const stop = useDesign.subscribe((state, before) => {
      if (!isHere || (state.card === before.card && state.photo === before.photo && state.patterns === before.patterns)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        // A message that offers it already points there.
        if (hasOffer() || !canUndo(useDesign.getState())) return;
        useTourState.setState({ undoShown: true });
        setIsShown(true);
      }, AFTER);
    });
    window.addEventListener('pointerdown', arrive, true);
    window.addEventListener('keydown', arrive, true);
    return () => {
      clearTimeout(timer);
      stop();
      window.removeEventListener('pointerdown', arrive, true);
      window.removeEventListener('keydown', arrive, true);
    };
  }, [isWaiting]);

  useEffect(() => {
    if (!isShown) return;
    const leave = () => setIsShown(false);
    const timer = setTimeout(leave, STAYS);
    // It lies over the card, so it makes room for whoever goes on there.
    const onPress = (event: PointerEvent) => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) leave();
    };
    window.addEventListener('pointerdown', onPress, true);
    // Pressing it is the best way to understand it.
    const stop = useDesign.subscribe((state, before) => state.future.length > before.future.length && leave());
    return () => {
      clearTimeout(timer);
      stop();
      window.removeEventListener('pointerdown', onPress, true);
    };
  }, [isShown]);

  return (
    <div ref={box} role="status">
      {isShown && isRunning && <Hint points="up" text={t('undo')} onClose={() => setIsShown(false)} />}
    </div>
  );
}
