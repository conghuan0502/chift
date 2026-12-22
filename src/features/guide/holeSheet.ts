import { cardSize, photoHeight } from '@/features/design/cards';
import type { CardSettings, Design } from '@/features/design/types';
import { holesOf } from '@/features/stitch/paths';
import type { Grid } from '@/features/stitch/types';
import { type Box, type Point, rotatePoint } from '@/features/studio/geometry';

const A4 = { long: 297, short: 210 };
export const TEST_LINE = 50;
/** Width of a printed dot. */
export const HOLE_MM = 0.6;
/** Distance from the note's line to its text, and the size of that text. */
export const NOTE = { textX: TEST_LINE + 5, fontSize: 3.6, lineHeight: 5 };
/** Room the note takes up, for keeping it away from the holes. */
const NOTE_ROOM = { width: 180, height: 12 };

/** An A4 page at real size. All positions are millimetres from the top left of the page. */
export interface HoleSheet {
  page: { width: number; height: number };
  card: Box;
  photo: Box | null;
  holes: Point[];
  /** Start of the test line. */
  note: Point;
}

/** Where a card lies on an A4 page. */
export function placeOnPage(card: CardSettings) {
  const { width, height } = cardSize(card);
  const page = width > height ? { width: A4.long, height: A4.short } : { width: A4.short, height: A4.long };
  const fillsPage = width === page.width && height === page.height;
  const inset = fillsPage ? 0 : 12;
  return { page, fillsPage, box: { x: inset, y: inset, width, height } };
}

/** `grids` are the charts of `design.patterns`, in the same order. */
export function planHoleSheet({ card, photo, patterns }: Design, grids: (Grid | null)[]): HoleSheet {
  const { page, fillsPage, box } = placeOnPage(card);
  const { x: inset, height } = box;

  const holes = patterns.flatMap(({ x, y, cell, angle = 0 }, i) => {
    const grid = grids[i];
    if (!grid) return [];
    const left = inset + x;
    const top = inset + y;
    const middle = { x: left + (grid.cols * cell) / 2, y: top + (grid.rows * cell) / 2 };
    return holesOf(grid).map((hole) => {
      const point = { x: left + hole.x * cell, y: top + hole.y * cell };
      return angle ? rotatePoint(point, middle, angle) : point;
    });
  });

  // Below the card when there is room. Otherwise on the card, where it covers the fewest holes.
  let note = { x: 14, y: height + inset + 12 };
  if (fillsPage) {
    const covered = (top: number) => holes.filter((h) => h.x < 12 + NOTE_ROOM.width && h.y > top - 3 && h.y < top - 3 + NOTE_ROOM.height).length;
    const top = 14;
    const bottom = height - 18;
    note = { x: 12, y: covered(top) < covered(bottom) ? top : bottom };
  }

  return {
    page,
    card: box,
    photo: photo && { x: inset + photo.x, y: inset + photo.y, width: photo.width, height: photoHeight(photo) },
    holes,
    note,
  };
}
