export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Which corner is being pulled: -1 is left or top, 1 is right or bottom. */
export interface Corner {
  h: -1 | 1;
  v: -1 | 1;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const roundMm = (value: number) => Math.round(value * 10) / 10;

/** Scales a box from one corner. The opposite corner stays put and the shape is kept. */
export function resizeFromCorner(box: Box, corner: Corner, pointer: Point, limits: { min: number; max: number }): Box {
  const anchorX = corner.h > 0 ? box.x : box.x + box.width;
  const anchorY = corner.v > 0 ? box.y : box.y + box.height;
  const scale = Math.max(
    ((pointer.x - anchorX) * corner.h) / box.width,
    ((pointer.y - anchorY) * corner.v) / box.height,
  );
  const width = clamp(box.width * scale, limits.min, limits.max);
  const height = (box.height * width) / box.width;
  return {
    x: corner.h > 0 ? anchorX : anchorX - width,
    y: corner.v > 0 ? anchorY : anchorY - height,
    width,
    height,
  };
}

/** Scales a box around its middle. */
export function resizeFromCenter(box: Box, width: number): Box {
  const height = (box.height * width) / box.width;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

const SNAP_MM = 1.5;

/** Pulls a box to the middle of the card when it is close. */
export function snapToCenter(box: Box, card: { width: number; height: number }) {
  const x = (card.width - box.width) / 2;
  const y = (card.height - box.height) / 2;
  const snapX = Math.abs(box.x - x) < SNAP_MM;
  const snapY = Math.abs(box.y - y) < SNAP_MM;
  return { x: snapX ? x : box.x, y: snapY ? y : box.y, snapX, snapY };
}

/** Keeps a strip of the box on the card, so it can always be picked up again. */
export function keepReachable(box: Box, card: { width: number; height: number }): Point {
  const strip = 8;
  return {
    x: clamp(box.x, strip - box.width, card.width - strip),
    y: clamp(box.y, strip - box.height, card.height - strip),
  };
}

export const isInside = (box: Box, card: { width: number; height: number }) =>
  box.x >= 0 && box.y >= 0 && box.x + box.width <= card.width && box.y + box.height <= card.height;

const middleOf = ({ x, y, width, height }: Box): Point => ({ x: x + width / 2, y: y + height / 2 });

/** Turns a point clockwise around another one. */
export function rotatePoint(point: Point, around: Point, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  const [sin, cos] = [Math.sin(radians), Math.cos(radians)];
  const [dx, dy] = [point.x - around.x, point.y - around.y];
  return { x: around.x + dx * cos - dy * sin, y: around.y + dx * sin + dy * cos };
}

/** The straight box around a turned one. */
export function boundsOf(box: Box, degrees: number): Box {
  if (!degrees) return box;
  const radians = (degrees * Math.PI) / 180;
  const [sin, cos] = [Math.abs(Math.sin(radians)), Math.abs(Math.cos(radians))];
  const width = box.width * cos + box.height * sin;
  const height = box.width * sin + box.height * cos;
  const middle = middleOf(box);
  return { x: middle.x - width / 2, y: middle.y - height / 2, width, height };
}

/** `keepReachable` for a turned box. */
export function keepTurnedReachable(box: Box, degrees: number, card: { width: number; height: number }): Box {
  const bounds = boundsOf(box, degrees);
  const kept = keepReachable(bounds, card);
  return { ...box, x: box.x + kept.x - bounds.x, y: box.y + kept.y - bounds.y };
}

/** `resizeFromCorner` for a turned box. The opposite corner stays put on the card. */
export function resizeTurned(box: Box, degrees: number, corner: Corner, pointer: Point, limits: { min: number; max: number }): Box {
  const middle = middleOf(box);
  const resized = resizeFromCorner(box, corner, rotatePoint(pointer, middle, -degrees), limits);
  // The box turns around its own middle, so the new middle has to be found on the card.
  const next = rotatePoint(middleOf(resized), middle, degrees);
  return { ...resized, x: next.x - resized.width / 2, y: next.y - resized.height / 2 };
}

interface Placed {
  /** Width of one stitch. */
  cell: number;
  middle: Point;
}

/**
 * Puts a chart on the card, around the same middle where there is room for that. It gets smaller
 * stitches when it is too large, down to `smallest`. `gap` is kept free along the edges.
 */
export function fitOnCard(
  { cols, rows }: { cols: number; rows: number },
  degrees: number,
  { cell, middle }: Placed,
  card: { width: number; height: number },
  { smallest, gap = 0 }: { smallest: number; gap?: number },
) {
  const oneMm = boundsOf({ x: 0, y: 0, width: cols, height: rows }, degrees);
  const most = Math.min((card.width * 0.94) / oneMm.width, (card.height * 0.94) / oneMm.height);
  const next = Math.max(smallest, Math.min(cell, Math.floor(most * 10) / 10));
  const inside = (at: number, length: number, room: number) =>
    length + gap * 2 > room ? room / 2 : clamp(at, length / 2 + gap, room - length / 2 - gap);
  const x = inside(middle.x, oneMm.width * next, card.width) - (cols * next) / 2;
  const y = inside(middle.y, oneMm.height * next, card.height) - (rows * next) / 2;
  return { cell: next, x: roundMm(x), y: roundMm(y) };
}

/** Whole degrees from -179 to 180. */
export function tidyAngle(degrees: number): number {
  const turned = ((Math.round(degrees) % 360) + 360) % 360;
  return turned > 180 ? turned - 360 : turned;
}

const SNAP_DEGREES = 4;

/** Pulls an angle to the closest eighth of a turn. In steps of 15 degrees when asked. */
export function snapAngle(degrees: number, inSteps: boolean): number {
  if (inSteps) return tidyAngle(Math.round(degrees / 15) * 15);
  const eighth = Math.round(degrees / 45) * 45;
  return tidyAngle(Math.abs(degrees - eighth) < SNAP_DEGREES ? eighth : degrees);
}

/** The angle that fits a corner piece, drawn for the top left, to each corner. */
const cornerAngle = ({ h, v }: Corner) => (h < 0 ? (v < 0 ? 0 : -90) : v < 0 ? 90 : 180);

/** Where a corner piece goes in the other three corners, as far from the edges as it is now. Empty while it is too close to the middle. */
export function otherCorners(box: Box, degrees: number, card: { width: number; height: number }): (Point & { angle: number })[] {
  const middle = middleOf(box);
  const own: Corner = { h: middle.x < card.width / 2 ? -1 : 1, v: middle.y < card.height / 2 ? -1 : 1 };
  const isClear = Math.abs(middle.x * 2 - card.width) >= box.width && Math.abs(middle.y * 2 - card.height) >= box.height;
  if (!isClear) return [];
  const extra = degrees - cornerAngle(own);
  return ([[-1, 1], [-1, -1], [1, -1]] as const).map(([keepH, keepV]) => {
    const corner = { h: own.h * keepH, v: own.v * keepV } as Corner;
    return {
      x: roundMm(keepH > 0 ? box.x : card.width - box.x - box.width),
      y: roundMm(keepV > 0 ? box.y : card.height - box.y - box.height),
      // Mirrored once, a piece leans the other way.
      angle: tidyAngle(cornerAngle(corner) + extra * keepH * keepV),
    };
  });
}
