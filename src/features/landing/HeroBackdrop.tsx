import { Needle } from '@/features/guide/Needle';
import styles from './Hero.module.css';

/** The squared paper behind the opening. heroIdle sews on it, and it is empty without motion. */
export function HeroBackdrop() {
  return (
    <svg data-backdrop className={styles.backdrop} aria-hidden>
      <g data-patches />
      <g data-sewing visibility="hidden">
        <path data-tail />
        <g data-needle>
          <Needle />
        </g>
      </g>
    </svg>
  );
}
