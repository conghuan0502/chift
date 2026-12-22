/** Size of one place on the canvas, at 100%. */
export const CELL = { width: 300, height: 288 };

export const ZOOM = { min: 0.5, max: 1.75 };

/** How far along the zoom is, from 0 to 1. Every step of the same factor is equally long. */
export const levelOf = (zoom: number) => Math.log(zoom / ZOOM.min) / Math.log(ZOOM.max / ZOOM.min);

export const zoomOf = (level: number) => ZOOM.min * (ZOOM.max / ZOOM.min) ** level;

export interface View {
  /** Where the middle of the canvas sits, in pixels from the middle of the window. */
  x: number;
  y: number;
  zoom: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Columns and rows, both ends included. */
export interface Range {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const WIDE = 1.7;

const mod = (value: number, size: number) => ((value % size) + size) % size;

/**
 * The canvas has no edge: every row repeats the whole list, shifted sideways.
 * This finds the shift that keeps two copies of one card as far apart as possible.
 * Windows are wider than tall, so rows count for more than columns.
 */
export function shiftFor(count: number): number {
  let best = 1;
  let farthest = 0;
  for (let shift = 1; shift < count; shift++) {
    let nearest = count;
    for (let row = 1; row < count && row * WIDE < nearest; row++) {
      const along = mod(-row * shift, count);
      nearest = Math.min(nearest, Math.hypot(row * WIDE, Math.min(along, count - along)));
    }
    if (nearest > farthest) {
      farthest = nearest;
      best = shift;
    }
  }
  return best;
}

export const indexAt = (column: number, row: number, count: number, shift: number) => mod(column + row * shift, count);

/** The places that show at least partly. */
export function visible({ x, y, zoom }: View, { width, height }: Size): Range {
  const cellWidth = CELL.width * zoom;
  const cellHeight = CELL.height * zoom;
  return {
    left: Math.round((-width / 2 - x) / cellWidth),
    right: Math.round((width / 2 - x) / cellWidth),
    top: Math.round((-height / 2 - y) / cellHeight),
    bottom: Math.round((height / 2 - y) / cellHeight),
  };
}

export const widen = ({ left, right, top, bottom }: Range): Range => ({ left: left - 1, right: right + 1, top: top - 1, bottom: bottom + 1 });

/** Zooms while the point under the pointer stays where it is. The point is measured from the middle of the window. */
export function zoomAt(view: View, wanted: number, point = { x: 0, y: 0 }): View {
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, wanted));
  const scale = zoom / view.zoom;
  return { x: point.x - (point.x - view.x) * scale, y: point.y - (point.y - view.y) * scale, zoom };
}

/** The smallest move that brings a whole place into the window. */
export function reveal({ x, y, zoom }: View, { width, height }: Size, column: number, row: number) {
  const nudge = (position: number, cell: number, room: number) => {
    const spare = Math.max(0, (room - cell) / 2);
    return Math.min(spare, Math.max(-spare, position)) - position;
  };
  return {
    x: x + nudge(x + column * CELL.width * zoom, CELL.width * zoom, width),
    y: y + nudge(y + row * CELL.height * zoom, CELL.height * zoom, height),
  };
}
