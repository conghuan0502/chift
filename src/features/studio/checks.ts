import { cardSize, TEAR_LIMIT } from '@/features/design/cards';
import type { Design, Pattern } from '@/features/design/types';
import { getChart } from '@/features/stitch/rasterize';
import { boundsOf, isInside } from './geometry';

/** Something worth a look before the card is stitched. */
export type Problem = { kind: 'sample' } | { kind: 'noWords' | 'offCard' | 'tight'; pattern: Pattern };

export async function findProblems({ card, photo, patterns }: Design): Promise<Problem[]> {
  const size = cardSize(card);
  const problems: Problem[] = photo?.sample ? [{ kind: 'sample' }] : [];
  const grids = await Promise.all(patterns.map(({ spec }) => getChart(spec)));
  patterns.forEach((pattern, i) => {
    const grid = grids[i];
    if (!grid) {
      problems.push({ kind: 'noWords', pattern });
      return;
    }
    const { x, y, cell, angle = 0 } = pattern;
    const bounds = boundsOf({ x, y, width: grid.cols * cell, height: grid.rows * cell }, angle);
    if (!isInside(bounds, size)) problems.push({ kind: 'offCard', pattern });
    if (cell < TEAR_LIMIT) problems.push({ kind: 'tight', pattern });
  });
  return problems;
}
