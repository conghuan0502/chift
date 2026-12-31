'use client';

import { type ReactNode, type RefObject, useId } from 'react';
import { useGSAP } from '@/lib/gsap';
import styles from './Dialog.module.css';
import { Window } from './Window';
import { openWindow } from './windowMotion';

interface DialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  onClose: () => void;
  /** A press outside does nothing, for work that is easily lost. */
  stays?: boolean;
  className?: string;
  bodyClassName?: string;
  /** What it grows out of, when that is not the button that was just pressed. */
  origin?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/** A small window over the page. It opens when it is rendered. */
export function Dialog({ ref, title, onClose, stays, className, bodyClassName, origin, children }: DialogProps) {
  const id = useId();
  useGSAP(
    () => {
      if (ref.current) openWindow(ref.current, { from: origin?.current });
    },
    { scope: ref },
  );
  return (
    <Window ref={ref} stays={stays} className={className} bodyClassName={[styles.content, bodyClassName].filter(Boolean).join(' ')} aria-labelledby={id} onClose={onClose}>
      <h2 id={id}>{title}</h2>
      {children}
    </Window>
  );
}
