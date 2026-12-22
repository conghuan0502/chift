import type { Idea } from '@/features/design/ideas';

/** A finished card that somebody made and sent in. */
export interface SharedCard {
  id: string;
  /** Empty when the maker left it out. */
  name: string;
  note: string;
  /** Width divided by height of the picture. */
  ratio: number;
}

export type ExploreItem = Idea | SharedCard;

export const isShared = (item: ExploreItem): item is SharedCard => !('design' in item);

export const pictureOf = ({ id }: SharedCard) => `/api/cards/${id}`;

export const NAME_LIMIT = 40;
export const NOTE_LIMIT = 140;

/** People's cards spread evenly between the ready-made ones. */
export function mix(ideas: ExploreItem[], shared: ExploreItem[]): ExploreItem[] {
  const [long, short] = ideas.length >= shared.length ? [ideas, shared] : [shared, ideas];
  if (!short.length) return long;
  const step = long.length / short.length;
  return long.flatMap((item, index) => {
    const turn = Math.floor(index / step);
    return Math.ceil(turn * step) === index ? [item, short[turn]] : [item];
  });
}
