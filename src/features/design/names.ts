import type { Translator } from '@/i18n/translator';
import type { Pattern } from './types';

/** How a pattern is called in lists, labels and the guide. */
export function patternName({ spec }: Pick<Pattern, 'spec'>, t: Translator) {
  if (spec.kind === 'motif') return t(`names.motifs.${spec.motif}`);
  return spec.text.trim().replace(/\s+/g, ' ') || t('names.emptyWords');
}
