import type { Design } from '@/features/design/types';
import { threadOf } from '@/features/stitch/threads';

const COUNT = 28;

/** Small crosses in the threads of the card. They wait out of sight behind it. */
export function Burst({ patterns, width, height }: { patterns: Design['patterns']; width: number; height: number }) {
  if (!patterns.length) return null;
  return (
    <g strokeWidth="1.3" strokeLinecap="round" aria-hidden>
      {Array.from({ length: COUNT }, (_, i) => (
        // Half of them on each side, spread from top to bottom.
        <g key={i} transform={`translate(${i % 2 ? width - 6 : 6} ${height * (0.15 + (0.5 * i) / COUNT)})`}>
          <path data-burst={i % 2 ? 'right' : 'left'} visibility="hidden" d="M-1.6 1.6l3.2 -3.2M1.6 1.6l-3.2 -3.2" stroke={threadOf(patterns[i % patterns.length].thread).hex} />
        </g>
      ))}
    </g>
  );
}
