import { CELL_LIMITS, cardSize, photoHeight, photoRatio, TEAR_LIMIT } from '@/features/design/cards';
import { type CropFrame, isWhole } from '@/features/design/crop';
import { useDesign } from '@/features/design/store';
import type { Pattern, Photo, PhotoCrop } from '@/features/design/types';
import { type AlphabetId, initialHeight } from '@/features/stitch/alphabets';
import { isCornerMotif, type MotifId } from '@/features/stitch/motifs';
import { getChart } from '@/features/stitch/rasterize';
import type { ChartSpec, Grid } from '@/features/stitch/types';
import { type LoadedPhoto, readPhoto } from './upload';
import { boundsOf, otherCorners, roundMm } from './geometry';
import { breakInMiddle } from './text';

export const MAX_WORDS = 48;
const DEFAULT_CELL = 2;

/** The largest stitch that keeps a chart on the card, up to the usual size. */
function fitCell(grid: Grid) {
  const { width, height } = cardSize(useDesign.getState().card);
  return Math.min(DEFAULT_CELL, (width * 0.86) / grid.cols, (height * 0.86) / grid.rows);
}

/** Adds a chart in the middle of the card. */
async function addChart(spec: ChartSpec) {
  const grid = await getChart(spec);
  if (!grid) return;
  const { card, patterns, addPattern } = useDesign.getState();
  const { width, height } = cardSize(card);
  const cell = Math.max(CELL_LIMITS.min, Math.floor(fitCell(grid) * 10) / 10);
  addPattern({
    spec,
    cell,
    thread: patterns.at(-1)?.thread ?? '321',
    x: roundMm((width - grid.cols * cell) / 2),
    y: roundMm((height - grid.rows * cell) / 2),
  });
}

/** Adds words, over two lines when one line would need stitches too small to sew. */
export async function addWords(text: string, alphabet: AlphabetId) {
  const spec: ChartSpec = { kind: 'text', text, alphabet, height: initialHeight(alphabet) };
  const grid = await getChart(spec);
  const isTight = grid !== null && fitCell(grid) < TEAR_LIMIT;
  await addChart(isTight ? { ...spec, text: breakInMiddle(text) } : spec);
}

let lastLetters = 0;

/** Sews words in other letters, around the same middle. Wider letters get smaller stitches when they would leave the card. */
export async function changeLetters(id: string, alphabet: AlphabetId) {
  const request = ++lastLetters;
  const before = useDesign.getState().patterns.find((p) => p.id === id);
  if (before?.spec.kind !== 'text') return;
  const spec: ChartSpec = { ...before.spec, alphabet, height: initialHeight(alphabet) };
  const [old, grid] = await Promise.all([getChart(before.spec), getChart(spec)]);
  const { card, patterns, checkpoint, patchPattern } = useDesign.getState();
  const pattern = patterns.find((p) => p.id === id);
  // Something else was chosen or typed in the meantime.
  if (request !== lastLetters || pattern?.spec !== before.spec) return;
  checkpoint();
  if (!old || !grid) {
    patchPattern(id, { spec });
    return;
  }
  const { cell, x, y, angle = 0 } = pattern;
  const size = cardSize(card);
  const oneMm = boundsOf({ x: 0, y: 0, width: grid.cols, height: grid.rows }, angle);
  const most = Math.min((size.width * 0.94) / oneMm.width, (size.height * 0.94) / oneMm.height);
  const nextCell = Math.max(CELL_LIMITS.min, Math.min(cell, Math.floor(most * 10) / 10));
  const [width, height] = [grid.cols * nextCell, grid.rows * nextCell];
  // Pushed back onto the card when the new letters reach over an edge.
  const inside = (middle: number, length: number, room: number) =>
    length > room ? room / 2 : Math.min(room - length / 2, Math.max(length / 2, middle));
  const middleX = inside(x + (old.cols * cell) / 2, oneMm.width * nextCell, size.width);
  const middleY = inside(y + (old.rows * cell) / 2, oneMm.height * nextCell, size.height);
  patchPattern(id, { spec, cell: nextCell, x: roundMm(middleX - width / 2), y: roundMm(middleY - height / 2) });
}

/** Space between a corner piece and the edges of the card. */
const CORNER_GAP_MM = 6;

export async function addMotif(motif: MotifId) {
  const spec: ChartSpec = { kind: 'motif', motif };
  if (!isCornerMotif(motif)) return addChart(spec);
  const grid = await getChart(spec);
  if (!grid) return;
  const { card, patterns, addPattern } = useDesign.getState();
  const size = cardSize(card);
  // Small enough for one in every corner.
  const cell = Math.floor(Math.min(DEFAULT_CELL, (Math.min(size.width, size.height) * 0.43) / grid.cols) * 10) / 10;
  const width = grid.cols * cell;
  const first = { x: CORNER_GAP_MM, y: CORNER_GAP_MM, angle: 0 };
  const places = [first, ...otherCorners({ ...first, width, height: width }, 0, size)];
  const place = places.find((spot) => !isTaken(spot, motif, patterns, width)) ?? first;
  addPattern({ spec, cell, thread: patterns.at(-1)?.thread ?? '321', ...place });
}

/** True when the same shape already sits about there. */
const isTaken = ({ x, y }: { x: number; y: number }, motif: MotifId, patterns: Pattern[], width: number) =>
  patterns.some((p) => p.spec.kind === 'motif' && p.spec.motif === motif && Math.hypot(p.x - x, p.y - y) < width / 2);

/** The corners a corner piece can still be copied to. */
export function freeCorners(pattern: Pattern, { cols, rows }: Pick<Grid, 'cols' | 'rows'>) {
  const { spec, cell, x, y, angle = 0 } = pattern;
  if (spec.kind !== 'motif' || !isCornerMotif(spec.motif)) return [];
  const { card, patterns } = useDesign.getState();
  const width = cols * cell;
  return otherCorners({ x, y, width, height: rows * cell }, angle, cardSize(card)).filter((spot) => !isTaken(spot, spec.motif, patterns, width));
}

/** Copies a corner piece to the corners without one, as one step to undo. */
export function fillCorners(pattern: Pattern, grid: Grid) {
  const copies = freeCorners(pattern, grid).map((spot) => ({ ...pattern, ...spot, id: crypto.randomUUID() }));
  if (!copies.length) return;
  const { checkpoint, patterns } = useDesign.getState();
  checkpoint();
  useDesign.setState({ patterns: [...patterns, ...copies] });
}

export function duplicatePattern(id: string) {
  const { patterns, addPattern } = useDesign.getState();
  const original = patterns.find((p) => p.id === id);
  if (!original) return;
  const { id: _, ...copy } = original;
  addPattern({ ...copy, x: copy.x + 6, y: copy.y + 6 });
}

function placePhoto({ src, ratio }: LoadedPhoto) {
  const { card, photo, setPhoto } = useDesign.getState();
  const size = cardSize(card);
  const width = Math.min(size.width * 0.64, size.height * 0.64 * ratio);
  const height = width / ratio;
  setPhoto({
    src,
    ratio,
    sample: false,
    crop: 'original',
    mono: photo?.mono ?? true,
    width: roundMm(width),
    x: roundMm((size.width - width) / 2),
    y: roundMm((size.height - height) / 2),
  });
}

export const PHOTO_MIN_MM = 20;
/** Widest a photo may be on the card, as a part of the card's width. */
export const PHOTO_MAX_PART = 1.5;

/** Keeps another part of a photo. It covers as much of the card as before, around the same middle. */
export function cropPhoto(photo: Photo, crop: PhotoCrop, frame: CropFrame): Photo {
  const next: Photo = { ...photo, crop: crop === 'free' && isWhole(frame) ? 'original' : crop, frame };
  const height = photoHeight(photo);
  const ratio = photoRatio(next);
  if (Math.abs(ratio / photoRatio(photo) - 1) < 0.001) return next;
  const most = cardSize(useDesign.getState().card).width * PHOTO_MAX_PART;
  const width = roundMm(Math.min(most, Math.max(PHOTO_MIN_MM, Math.sqrt(photo.width * height * ratio))));
  return {
    ...next,
    width,
    x: roundMm(photo.x + (photo.width - width) / 2),
    y: roundMm(photo.y + (height - width / ratio) / 2),
  };
}

/** Reads a chosen file and puts it on the card. Rejects with a PhotoError. */
export const addPhotoFile = async (file: File) => placePhoto(await readPhoto(file));
