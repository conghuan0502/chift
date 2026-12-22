import { type CropFrame, largestFrame, WHOLE } from './crop';
import type { CardSettings, Photo, PhotoCrop } from './types';

export const CARD_SIZES = {
  a5: { long: 210, short: 148 },
  photo5x7: { long: 178, short: 127 },
  a4: { long: 297, short: 210 },
  square: { long: 150, short: 150 },
} as const;

export type CardSizeId = keyof typeof CARD_SIZES;
export const CARD_SIZE_IDS = Object.keys(CARD_SIZES) as CardSizeId[];

interface CardColor {
  hex: string;
  /** A square picture of the surface, drawn over the colour. */
  texture?: string;
}

/** Width of the area a texture picture covers. As long as the largest card, so its grain never stretches. */
export const TEXTURE_MM = 297;

export const CARD_COLORS = {
  // Papers
  white: { hex: '#fdfcf8' },
  ivory: { hex: '#f3e9d6' },
  paper: { hex: '#e5e5e5', texture: '/textures/rough-paper.webp' },
  dove: { hex: '#c8c5c1' },
  kraft: { hex: '#c7a57c' },
  butter: { hex: '#f6ecb4' },
  // Pale
  peach: { hex: '#f8cdb2' },
  pink: { hex: '#f2c0cb' },
  lilac: { hex: '#d8cbe6' },
  sky: { hex: '#cddfeb' },
  mint: { hex: '#c3e2d2' },
  sage: { hex: '#cbd6b4' },
  // Bright
  marigold: { hex: '#f0ae2e' },
  terracotta: { hex: '#c5633f' },
  rose: { hex: '#e2708c' },
  cherry: { hex: '#b51a2b' },
  blue: { hex: '#061cfb' },
  teal: { hex: '#1f7a7a' },
  // Dark
  burgundy: { hex: '#5a1728' },
  chocolate: { hex: '#49301f' },
  plum: { hex: '#46264f' },
  forest: { hex: '#21402f' },
  navy: { hex: '#1a2950' },
  night: { hex: '#2b2d38' },
} satisfies Record<string, CardColor>;

export type CardColorId = keyof typeof CARD_COLORS;
export const cardColor = (id: CardColorId): CardColor => CARD_COLORS[id];
export const CARD_COLOR_IDS = Object.keys(CARD_COLORS) as CardColorId[];

export function cardSize({ size, orientation }: CardSettings) {
  const { long, short } = CARD_SIZES[size];
  return orientation === 'landscape' ? { width: long, height: short } : { width: short, height: long };
}

/** Width divided by height of the crops with a fixed shape. */
export const CROP_RATIOS: Partial<Record<PhotoCrop, number>> = {
  square: 1,
  portrait: 4 / 5,
  landscape: 3 / 2,
};

/** The largest part of a photo with the shape of a crop, close to the part that was kept before. */
export function frameFor(crop: PhotoCrop, ratio: number, around?: CropFrame): CropFrame {
  const shape = CROP_RATIOS[crop];
  return shape ? largestFrame(ratio, shape, around) : WHOLE;
}

export const frameOf = ({ frame, crop, ratio }: Pick<Photo, 'crop' | 'ratio' | 'frame'>) => frame ?? frameFor(crop, ratio);

export function photoRatio(photo: Pick<Photo, 'crop' | 'ratio' | 'frame'>) {
  const shape = CROP_RATIOS[photo.crop];
  if (shape) return shape;
  const { width, height } = frameOf(photo);
  return (photo.ratio * width) / height;
}

export const photoHeight = (photo: Photo) => photo.width / photoRatio(photo);

export const CELL_LIMITS = { min: 1.2, max: 6 };
/** Below this the holes sit close enough to tear thin card. */
export const TEAR_LIMIT = 1.8;
