'use client';

import { type ComponentProps, useImperativeHandle, useRef } from 'react';
import { Link } from '@/i18n/navigation';
import styles from './Button.module.css';
import { LinkPending } from './LinkPending';
import { StitchedEdge } from './StitchedEdge';
import type { Side } from './tooltipPlace';
import { useButtonMotion } from './useButtonMotion';

type Look = 'solid' | 'outline' | 'plain' | 'light';

interface Shared {
  look?: Look;
  /** Large is for the one thing to do in a part of a page. */
  size?: 'normal' | 'large';
  /** What it started is on its way. It keeps the focus, but does nothing when it is pressed again. */
  busy?: boolean;
}

const classes = (look: Look, size: Shared['size'], busy?: boolean, className?: string) =>
  [styles.button, styles[look], size === 'large' && styles.large, busy && 'sewing', className].filter(Boolean).join(' ');

export function Button({ ref, look = 'outline', size, busy, className, onClick, children, ...props }: ComponentProps<'button'> & Shared) {
  const button = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => button.current!);
  useButtonMotion(button, props.disabled);
  return (
    <button
      ref={button}
      type="button"
      className={classes(look, size, busy, className)}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      <StitchedEdge radius={6} className={styles.edge} />
      {children}
    </button>
  );
}

interface IconButtonProps extends Omit<ComponentProps<typeof Button>, 'aria-label'> {
  /** Its name, which is also its tooltip. */
  label: string;
  /** Keys that do the same, as they are shown. */
  keys?: string;
  /** Where the tooltip goes. Below when left out. */
  tipSide?: Side;
}

/** A square button that shows only an icon. For actions with a sign most people know. */
export function IconButton({ label, keys, tipSide, className, ...props }: IconButtonProps) {
  return (
    <Button
      aria-label={label}
      aria-keyshortcuts={keys?.replace('Ctrl', 'Control')}
      data-tip={label}
      data-tip-keys={keys}
      data-tip-side={tipSide}
      className={[styles.icon, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

export function ButtonLink({ ref, look = 'solid', size, busy, className, onClick, children, ...props }: ComponentProps<typeof Link> & Shared) {
  const link = useRef<HTMLAnchorElement>(null);
  useImperativeHandle(ref, () => link.current!);
  useButtonMotion(link);
  return (
    <Link
      ref={link}
      className={classes(look, size, busy, className)}
      aria-busy={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      <StitchedEdge radius={6} className={styles.edge} />
      {children}
      <LinkPending />
    </Link>
  );
}
