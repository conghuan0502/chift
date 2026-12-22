'use client';

import { type ReactNode, type RefObject, useId } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Dialog.module.css';

interface DialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  onClose: () => void;
  className?: string;
  /** Moves the window in, in place of the usual way. */
  onOpen?: (box: HTMLDialogElement) => void;
  /** Asked to close, by Escape or a press outside. Has to close the window itself. */
  onLeave?: () => void;
  children: ReactNode;
}

/** A small window over the page. It opens when it is rendered. */
export function Dialog({ ref, title, onClose, className, onOpen, onLeave, children }: DialogProps) {
  const id = useId();
  useGSAP(
    () => {
      const box = ref.current;
      if (!box || box.open) return;
      box.showModal();
      if (!canAnimate()) return;
      if (onOpen) onOpen(box);
      else gsap.from(box, { y: 18, autoAlpha: 0, duration: 0.35, clearProps: 'all' });
    },
    { scope: ref },
  );
  return (
    <dialog
      ref={ref}
      className={[styles.dialog, className].filter(Boolean).join(' ')}
      aria-labelledby={id}
      onClose={onClose}
      onCancel={(event) => {
        if (!onLeave || event.target !== ref.current) return;
        event.preventDefault();
        onLeave();
      }}
      onClick={(event) => {
        if (event.target !== ref.current) return;
        if (onLeave) onLeave();
        else ref.current?.close();
      }}
    >
      <div className={styles.content}>
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
