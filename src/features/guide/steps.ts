import { cardSize, photoHeight } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import type { Design, Pattern } from '@/features/design/types';
import { placeOnPage } from './holeSheet';
import { pageFor } from './photoPage';
import type { Translator } from '@/i18n/translator';

export type GuideStep =
  | { id: string; kind: 'supplies' | 'lines' | 'card' | 'photo' | 'holes' | 'finish'; title: string; body: string[] }
  | { id: string; kind: 'sew'; title: string; pattern: Pattern };

/** Ticked once the test line on the printed sheet has the right length. */
export const LINE_MEASURED = 'holes.line';

/** How far someone is with making the card. */
export interface Progress {
  /** Half stitches sewn, by pattern id. */
  sewn: Record<string, number>;
  /** What was ticked off. */
  made: string[];
}

export const sewnIn = (step: GuideStep, { sewn }: Progress) => sewn[step.id] ?? 0;

/** Words that were changed since start over, although they were ticked off before. */
export const isDone = (step: GuideStep, progress: Progress) =>
  progress.made.includes(step.id) && (step.kind !== 'sew' || sewnIn(step, progress) > 0);

/** Where to go on: in the middle of a word, at a word that was left out, or after what was done last. */
export function resumeAt(steps: GuideStep[], progress: Progress) {
  const begun = steps.findLastIndex((step) => step.kind === 'sew' && sewnIn(step, progress) > 0 && !isDone(step, progress));
  if (begun >= 0) return begun;
  const next = steps.findLastIndex((step) => isDone(step, progress)) + 1;
  const leftOut = steps.findIndex((step, i) => i < next && step.kind === 'sew' && !isDone(step, progress));
  return leftOut >= 0 ? leftOut : Math.min(next, steps.length - 1);
}

/** Distance from the card edge, also when the photo runs over it. */
function offset(value: number, edge: 'Left' | 'Top', t: Translator) {
  if (value >= 0.5) return t(`steps.photo.from${edge}`, { mm: Math.round(value) });
  if (value > -0.5) return t(`steps.photo.level${edge}`);
  return t(`steps.photo.over${edge}`, { mm: Math.round(-value) });
}

const sewTitle = (pattern: Pattern, t: Translator) =>
  pattern.spec.kind === 'motif'
    ? t('steps.sewMotif', { name: patternName(pattern, t).toLowerCase() })
    : t('steps.sewWords', { name: patternName(pattern, t) });

export function planSteps({ card, photo, patterns }: Design, t: Translator): GuideStep[] {
  const { width, height } = cardSize(card);
  const { fillsPage } = placeOnPage(card);
  const steps: GuideStep[] = [
    { id: 'supplies', kind: 'supplies', title: t('steps.supplies.title'), body: [t('steps.supplies.body')] },
    ...(card.lines
      ? [{ id: 'lines', kind: 'lines' as const, title: t('steps.lines.title'), body: [`${t('steps.lines.print')} ${t(fillsPage ? 'steps.lines.fullPage' : 'steps.lines.edge')}`, t('steps.lines.draw', { color: t(`names.lineColors.${card.lineColor ?? 'blue'}`).toLowerCase() })] }]
      : []),
    {
      id: 'card',
      kind: 'card',
      title: t('steps.card.title'),
      body: [t(card.lines && !fillsPage ? 'steps.card.bodyLines' : 'steps.card.body', { width: Math.round(width), height: Math.round(height) })],
    },
  ];

  if (photo) {
    const size = { width: Math.round(photo.width), height: Math.round(photoHeight(photo)) };
    steps.push({
      id: 'photo',
      kind: 'photo',
      title: t('steps.photo.title'),
      body: [
        t(photo.mono ? 'steps.photo.printMono' : 'steps.photo.print', size),
        ...(pageFor(photo) ? [t('steps.photo.page')] : []),
        t('steps.photo.place', { horizontal: offset(photo.x, 'Left', t), vertical: offset(photo.y, 'Top', t) }),
      ],
    });
  }

  steps.push({
    id: 'holes',
    kind: 'holes',
    title: t('steps.holes.title'),
    body: [t('steps.holes.print'), t('steps.holes.pierce')],
  });

  for (const pattern of patterns) {
    steps.push({ id: pattern.id, kind: 'sew', title: sewTitle(pattern, t), pattern });
  }

  steps.push({
    id: 'finish',
    kind: 'finish',
    title: t('steps.finish.title'),
    body: [t('steps.finish.tuck'), t('steps.finish.frame')],
  });
  return steps;
}
