import { channelsOf } from '../../lib/color';
import { type CardColorId, cardColor, cardSize } from './cards';
import type { CardSettings } from './types';

/** Lines printed on the card, behind the photo and the stitches. */
export const LINE_IDS = ['poster', 'large', 'medium', 'small', 'graph', 'double', 'ruled'] as const;
export type LineId = (typeof LINE_IDS)[number];

export const LINE_COLORS = {
  blue: '#1c3fc4',
  black: '#17151b',
  grey: '#a5a1a0',
  red: '#c02336',
  green: '#2f7a4b',
  white: '#fffdf4',
} as const;
export type LineColorId = keyof typeof LINE_COLORS;
export const LINE_COLOR_IDS = Object.keys(LINE_COLORS) as LineColorId[];

export interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Thickness in mm. */
  width: number;
}

const FINE = 0.25;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Even places along a side. The rest is shared by both ends, so the pattern sits in the middle. */
function places(length: number, pitch: number) {
  const count = Math.floor((length - 0.5) / pitch);
  return range(count + 1).map((i) => (length - count * pitch) / 2 + i * pitch);
}

const squares = (w: number, h: number, pitch: number, width = FINE): Line[] => [
  ...places(w, pitch).map((x) => ({ x1: x, y1: 0, x2: x, y2: h, width })),
  ...places(h, pitch).map((y) => ({ x1: 0, y1: y, x2: w, y2: y, width })),
];

const DRAW: Record<LineId, (w: number, h: number) => Line[]> = {
  /** A frame with a few large fields, like the grid of a poster. */
  poster: (w, h) => {
    const edge = 8;
    const [cols, rows] = w > h ? [4, 4] : w === h ? [3, 4] : [3, 6];
    return [
      ...range(cols + 1).map((i) => edge + ((w - edge * 2) * i) / cols).map((x) => ({ x1: x, y1: edge, x2: x, y2: h - edge, width: 0.35 })),
      ...range(rows + 1).map((i) => edge + ((h - edge * 2) * i) / rows).map((y) => ({ x1: edge, y1: y, x2: w - edge, y2: y, width: 0.35 })),
    ];
  },
  large: (w, h) => squares(w, h, 20, 0.35),
  medium: (w, h) => squares(w, h, 10),
  small: (w, h) => squares(w, h, 5, 0.18),
  graph: (w, h) => [...squares(w, h, 5, 0.12), ...squares(w, h, 25, 0.45)],
  double: (w, h) => [-0.9, 0.9].flatMap((shift) => squares(w, h, 20).map((l) => (l.x1 === l.x2 ? { ...l, x1: l.x1 + shift, x2: l.x2 + shift } : { ...l, y1: l.y1 + shift, y2: l.y2 + shift }))),
  ruled: (w, h) => places(h, 8).map((y) => ({ x1: 0, y1: y, x2: w, y2: y, width: FINE })),
};

export function linesOf(card: CardSettings): Line[] {
  const { width, height } = cardSize(card);
  return card.lines ? DRAW[card.lines](width, height) : [];
}

export const lineColor = ({ lineColor: id = 'blue' }: CardSettings) => LINE_COLORS[id];

function luminance(hex: string) {
  const [r, g, b] = channelsOf(hex).map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The line colour, or black or white when it would hardly show on the card. */
export function visibleLineColor(id: LineColorId, background: CardColorId): LineColorId {
  const behind = luminance(cardColor(background).hex);
  const [dark, light] = [luminance(LINE_COLORS[id]), behind].sort((a, b) => a - b);
  if ((light + 0.05) / (dark + 0.05) >= 2) return id;
  return behind > 0.3 ? 'black' : 'white';
}
