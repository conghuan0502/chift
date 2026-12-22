import type { ThreadCode } from '@/features/stitch/threads';
import type { ChartSpec } from '@/features/stitch/types';
import type { CardColorId, CardSizeId } from './cards';
import type { CropFrame } from './crop';
import type { LineColorId, LineId } from './lines';

/** All positions and sizes are millimetres from the top left of the card. */
export interface CardSettings {
  size: CardSizeId;
  orientation: 'landscape' | 'portrait';
  color: CardColorId;
  /** Lines printed on the card. None when left out. */
  lines?: LineId;
  lineColor?: LineColorId;
}

export type PhotoCrop = 'original' | 'square' | 'portrait' | 'landscape' | 'free';

export interface Photo {
  src: string;
  /** True for the photos that come with the site. */
  sample: boolean;
  /** Width divided by height of the file. */
  ratio: number;
  crop: PhotoCrop;
  /** The part that is kept. The middle of the photo when left out. */
  frame?: CropFrame;
  mono: boolean;
  x: number;
  y: number;
  width: number;
}

export interface Pattern {
  id: string;
  spec: ChartSpec;
  thread: ThreadCode;
  /** Width of one stitch. */
  cell: number;
  x: number;
  y: number;
  /** Degrees clockwise around its middle, from -180 to 180. Straight when left out. */
  angle?: number;
}

export interface Design {
  card: CardSettings;
  photo: Photo | null;
  patterns: Pattern[];
}

/** "photo", the id of a pattern, or nothing. */
export type Selection = string | null;
