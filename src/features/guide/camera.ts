import type { Box, Point } from '@/features/studio/geometry';

export interface Limits {
  /** Smallest and largest width of what is shown, in millimetres. */
  min: number;
  max: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const middleOf = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 });

/** Shows less (factor above 1) or more around a point that stays where it is on screen. */
export function zoomAt(box: Box, factor: number, point: Point, { min, max }: Limits): Box {
  const width = clamp(box.width / factor, min, max);
  const scale = width / box.width;
  return {
    x: point.x - (point.x - box.x) * scale,
    y: point.y - (point.y - box.y) * scale,
    width,
    height: box.height * scale,
  };
}

/** The same view with another middle. */
export const centreOn = (box: Box, { x, y }: Point): Box => ({ ...box, x: x - box.width / 2, y: y - box.height / 2 });

/** Keeps the middle of the view on the card, so it cannot get lost. */
export function keepOnCard(box: Box, card: { width: number; height: number }, margin = 0): Box {
  const { x, y } = middleOf(box);
  return centreOn(box, { x: clamp(x, -margin, card.width + margin), y: clamp(y, -margin, card.height + margin) });
}

/** Millimetres per screen pixel. The whole box is always visible, so the tighter side decides. */
export const unitsPerPixel = (box: Box, screen: { width: number; height: number }) =>
  Math.max(box.width / screen.width, box.height / screen.height);
