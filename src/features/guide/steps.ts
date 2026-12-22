import { cardSize, photoHeight } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import type { Design, Pattern } from '@/features/design/types';
import { placeOnPage } from './holeSheet';
import { pageFor } from './photoPage';
import type { Translator } from '@/i18n/translator';

export type GuideStep =
  | { id: string; kind: 'supplies' | 'lines' | 'card' | 'photo' | 'holes' | 'finish'; title: string; body: string[] }
  | { id: string; kind: 'sew'; title: string; pattern: Pattern };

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
