import { routing } from '@/i18n/routing';
import { ideasFor } from './ideas';
import type { Design, Pattern } from './types';

type Work = Design & {
  /** Half stitches sewn, by pattern id. */
  sewn: Record<string, number>;
  /** What was ticked off in the guide. */
  made?: string[];
};

const contentOf = ({ card, photo, patterns }: Design) => JSON.stringify([card, photo, patterns]);

export const isSameContent = (a: Design, b: Design) => contentOf(a) === contentOf(b);

const isSewn = ({ id }: Pattern, sewn: Work['sewn']) => (sewn[id] ?? 0) > 0;

/** True once the holes of a real card are pierced. Stitches that move after that no longer fit it. */
export const isPierced = ({ made }: Pick<Work, 'made'>) => made?.includes('holes') ?? false;

/** True once someone has pierced the card, or started sewing something that is on it. */
export const isInProgress = (work: Pick<Work, 'patterns' | 'sewn' | 'made'>) => isPierced(work) || work.patterns.some((p) => isSewn(p, work.sewn));

/** The card a new visitor starts from, in any language, without a change or a stitch. */
export const isStartingCard = (work: Work) =>
  !isInProgress(work) && routing.locales.some((locale) => isSameContent(ideasFor(locale)[0].design, work));

/** Any ready-made card without a change or a stitch. Nobody's work is lost when it is replaced. */
export const isUntouched = (work: Work) =>
  !isInProgress(work) && routing.locales.some((locale) => ideasFor(locale).some(({ design }) => isSameContent(design, work)));

/** Words that still say what came with a ready-made card, also when they were moved or got another colour. */
export const hasSampleText = ({ id, spec }: Pattern) =>
  spec.kind === 'text' &&
  routing.locales.some((locale) =>
    ideasFor(locale).some(({ design }) =>
      design.patterns.some((sample) => sample.id === id && sample.spec.kind === 'text' && sample.spec.text === spec.text.trim()),
    ),
  );

/**
 * Words that came with a ready-made card and are still as they came.
 * Their id is not enough to tell, because it stays the same when they are edited.
 */
export function isSampleWords(pattern: Pattern, sewn: Work['sewn']) {
  if (pattern.spec.kind !== 'text' || isSewn(pattern, sewn)) return false;
  const content = JSON.stringify(pattern);
  return routing.locales.some((locale) =>
    ideasFor(locale).some(({ design }) => design.patterns.some((sample) => JSON.stringify(sample) === content)),
  );
}
