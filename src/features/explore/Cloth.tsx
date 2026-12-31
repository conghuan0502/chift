import { useId } from 'react';
import { Needle } from '@/features/guide/Needle';
import styles from './Cloth.module.css';

/** The edge of the green table of the Explore section, which lies over the end of the section before it. See clothMotion.ts. */
export function Cloth() {
  const id = useId();
  return (
    <svg data-cloth className={styles.cloth} fill="none" aria-hidden>
      <clipPath id={id}>
        {/* Twice as wide, because at the end it starts well before the left edge. */}
        <rect data-sewn y="-60" width="200%" height="200" />
      </clipPath>
      <path data-shade className={styles.shade} />
      <path data-shade className={styles.shade} />
      <path data-shade className={styles.shade} />
      <path data-green className={styles.green} />
      <path data-seam className={styles.seam} clipPath={`url(#${id})`} />
      <g data-needle visibility="hidden">
        {/* Laid flat, with its eye where the thread ends. */}
        <g transform="translate(74 0) rotate(-90) scale(15)">
          <Needle />
        </g>
      </g>
    </svg>
  );
}
