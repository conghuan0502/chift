'use client';

import { useLinkStatus } from 'next/link';
import styles from './Button.module.css';

/** Shows inside a link that the page it leads to is still loading. */
export function LinkPending() {
  return useLinkStatus().pending ? <span className={`${styles.pending} sewing`} aria-hidden /> : null;
}
