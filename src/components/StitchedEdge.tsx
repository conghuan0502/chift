import { useId } from 'react';
import { Needle } from '@/features/guide/Needle';
import styles from './StitchedEdge.module.css';

interface StitchedEdgeProps {
  className?: string;
  radius: number;
  needle?: boolean;
}

/**
 * A running stitch just inside the edge of a box. Move the dash offset of [data-edge] from 1 to 0 to sew it.
 * The dash is a little longer than the edge and shorter than 1. If all were equal, a speck of it would show at rest.
 */
export function StitchedEdge({ className, radius, needle }: StitchedEdgeProps) {
  const id = useId();
  return (
    <svg className={[styles.edge, className].filter(Boolean).join(' ')} fill="none" aria-hidden>
      <mask id={id} maskUnits="userSpaceOnUse" x="-5%" y="-5%" width="110%" height="110%">
        <rect data-edge width="100%" height="100%" rx={radius} pathLength={0.99} strokeDasharray="0.995 1.1" stroke="#fff" strokeWidth="8" />
      </mask>
      <rect data-seam width="100%" height="100%" rx={radius} className={styles.seam} mask={`url(#${id})`} />
      {needle && (
        <g data-needle visibility="hidden">
          <g transform="scale(8)">
            <Needle />
          </g>
        </g>
      )}
    </svg>
  );
}
