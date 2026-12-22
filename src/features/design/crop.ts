/** The part of a photo that is kept, as fractions of the file: 0 is the left or top edge, 1 the right or bottom. */
export interface CropFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Which edges are being pulled: -1 is left or top, 1 is right or bottom, 0 leaves that direction alone. */
export interface Handle {
  h: -1 | 0 | 1;
  v: -1 | 0 | 1;
}

export const WHOLE: CropFrame = { x: 0, y: 0, width: 1, height: 1 };

/** A smaller part than this prints as a blur. */
const MIN_SIDE = 0.15;
const CLOSE = 0.002;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const isWhole = (frame: CropFrame) => frame.width > 1 - CLOSE && frame.height > 1 - CLOSE;

const place = (width: number, height: number, middleX: number, middleY: number): CropFrame => ({
  x: clamp(middleX - width / 2, 0, 1 - width),
  y: clamp(middleY - height / 2, 0, 1 - height),
  width,
  height,
});

const middleOf = ({ x, y, width, height }: CropFrame) => [x + width / 2, y + height / 2] as const;

/** The largest frame of a shape, as close to the middle of another frame as the photo allows. Both ratios are width / height. */
export function largestFrame(photoRatio: number, shape: number, around: CropFrame = WHOLE): CropFrame {
  const relative = shape / photoRatio;
  const width = Math.min(1, relative);
  return place(width, width / relative, ...middleOf(around));
}

export const moveFrame = (frame: CropFrame, dx: number, dy: number): CropFrame => ({
  ...frame,
  x: clamp(frame.x + dx, 0, 1 - frame.width),
  y: clamp(frame.y + dy, 0, 1 - frame.height),
});

function zoomLimits({ width, height }: CropFrame) {
  const largest = Math.min(1 / width, 1 / height);
  return { largest, smallest: Math.min(largest, Math.max(MIN_SIDE / width, MIN_SIDE / height)) };
}

/** How far a frame is zoomed in. 1 is the largest frame of its shape. */
export const zoomOf = (frame: CropFrame) => zoomLimits(frame).largest;

export function maxZoom(frame: CropFrame) {
  const { largest, smallest } = zoomLimits(frame);
  return largest / smallest;
}

/** Zooms around the middle of the frame and keeps its shape. */
export function zoomFrame(frame: CropFrame, zoom: number): CropFrame {
  const { largest, smallest } = zoomLimits(frame);
  const scale = clamp(largest / zoom, smallest, largest);
  return place(Math.min(1, frame.width * scale), Math.min(1, frame.height * scale), ...middleOf(frame));
}

/** Pulls an edge or corner to a point. The opposite side stays put. `keepShape` works with corners only. */
export function resizeFrame(frame: CropFrame, { h, v }: Handle, point: { x: number; y: number }, keepShape: boolean): CropFrame {
  const right = frame.x + frame.width;
  const bottom = frame.y + frame.height;
  // The side that stays put, and the room between it and the edge of the photo.
  const anchorX = h > 0 ? frame.x : right;
  const anchorY = v > 0 ? frame.y : bottom;
  const roomX = h > 0 ? 1 - anchorX : anchorX;
  const roomY = v > 0 ? 1 - anchorY : anchorY;

  let width = h ? clamp((point.x - anchorX) * h, Math.min(MIN_SIDE, roomX), roomX) : frame.width;
  let height = v ? clamp((point.y - anchorY) * v, Math.min(MIN_SIDE, roomY), roomY) : frame.height;
  if (keepShape) {
    const relative = frame.width / frame.height;
    const most = Math.min(roomX, roomY * relative);
    width = clamp(Math.max(width, height * relative), Math.min(most, Math.max(MIN_SIDE, MIN_SIDE * relative)), most);
    height = width / relative;
  }
  return {
    x: h < 0 ? anchorX - width : frame.x,
    y: v < 0 ? anchorY - height : frame.y,
    width,
    height,
  };
}
