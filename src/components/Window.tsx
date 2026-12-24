'use client';

import type { ComponentProps, RefObject } from 'react';
import { StitchedEdge } from './StitchedEdge';
import styles from './Window.module.css';
import { leaveWindow } from './windowMotion';

interface WindowProps extends Omit<ComponentProps<'dialog'>, 'ref'> {
  ref: RefObject<HTMLDialogElement | null>;
  /** Large is for looking at something up close. It fills a phone. */
  size?: 'normal' | 'large';
  /** A press outside does nothing, for work that is easily lost. */
  stays?: boolean;
  bodyClassName?: string;
}

/** The look of every window over the page, with a seam along its edge. Open it with openWindow and close it with leaveWindow. */
export function Window({ ref, size, stays, className, bodyClassName, children, ...props }: WindowProps) {
  return (
    <dialog
      ref={ref}
      className={[styles.window, size === 'large' && styles.large, className].filter(Boolean).join(' ')}
      onCancel={(event) => {
        // A file picker inside reports this too.
        if (event.target !== ref.current) return;
        event.preventDefault();
        leaveWindow(ref.current);
      }}
      onClick={(event) => {
        if (!stays && event.target === ref.current) leaveWindow(ref.current);
      }}
      {...props}
    >
      <div className={styles.frame}>
        <div className={[styles.body, bodyClassName].filter(Boolean).join(' ')}>{children}</div>
      </div>
      <StitchedEdge radius={14} className={styles.edge} />
    </dialog>
  );
}
