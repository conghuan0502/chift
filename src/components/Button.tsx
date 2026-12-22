import { Link } from '@/i18n/navigation';
import type { ComponentProps } from 'react';
import styles from './Button.module.css';

type Look = 'solid' | 'outline' | 'plain' | 'light';

const classes = (look: Look, className?: string) => [styles.button, styles[look], className].filter(Boolean).join(' ');

export function Button({ look = 'outline', className, ...props }: ComponentProps<'button'> & { look?: Look }) {
  return <button type="button" className={classes(look, className)} {...props} />;
}

export function ButtonLink({ look = 'solid', className, ...props }: ComponentProps<typeof Link> & { look?: Look }) {
  return <Link className={classes(look, className)} {...props} />;
}
