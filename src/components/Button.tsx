import { Link } from '@/i18n/navigation';
import type { ComponentProps } from 'react';
import styles from './Button.module.css';
import { LinkPending } from './LinkPending';

type Look = 'solid' | 'outline' | 'plain' | 'light';

interface Shared {
  look?: Look;
  /** What it started is on its way. It keeps the focus, but does nothing when it is pressed again. */
  busy?: boolean;
}

const classes = (look: Look, busy?: boolean, className?: string) =>
  [styles.button, styles[look], busy && 'sewing', className].filter(Boolean).join(' ');

export function Button({ look = 'outline', busy, className, onClick, ...props }: ComponentProps<'button'> & Shared) {
  return (
    <button
      type="button"
      className={classes(look, busy, className)}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      {...props}
    />
  );
}

export function ButtonLink({ look = 'solid', busy, className, onClick, children, ...props }: ComponentProps<typeof Link> & Shared) {
  return (
    <Link
      className={classes(look, busy, className)}
      aria-busy={busy || undefined}
      onClick={busy ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      {children}
      <LinkPending />
    </Link>
  );
}
