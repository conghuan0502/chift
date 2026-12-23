import { CELL_LIMITS, cardSize, photoHeight, photoRatio, TEAR_LIMIT } from '@/features/design/cards';
import { type CropFrame, isWhole } from '@/features/design/crop';
import { useDesign } from '@/features/design/store';
import type { CardSettings, Pattern, Photo, PhotoCrop } from '@/features/design/types';
import { isSampleWords } from '@/features/design/untouched';
import { type AlphabetId, initialHeight } from '@/features/stitch/alphabets';
import { isCornerMotif, type MotifId } from '@/features/stitch/motifs';
import { getChart } from '@/features/stitch/rasterize';
import type { ChartSpec, Grid } from '@/features/stitch/types';
import { type LoadedPhoto, readPhoto } from './upload';
import { boundsOf, fitOnCard, isInside, otherCorners, resizeFromCenter, roundMm } from './geometry';
import { breakInto } from './text';

export const MAX_WORDS = 48;
const DEFAULT_CELL = 2;

/** The largest stitch that keeps a chart on the card, up to the usual size. */
function fitCell(grid: Grid) {
  const { width, height } = cardSize(useDesign.getState().card);
  return Math.min(DEFAULT_CELL, (width * 0.86) / grid.cols, (height * 0.86) / grid.rows);
}

/** Adds a chart in the middle of the card. False when there was nothing to stitch. */
async function addChart(spec: ChartSpec) {
  const grid = await getChart(spec);
  if (!grid) return false;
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
  return true;
}

const MOST_LINES = 4;

/** Breaks words over as few lines as it takes for stitches that are large enough to sew, or else the largest there are. */
async function breakToFit(spec: Extract<ChartSpec, { kind: 'text' }>) {
  let best = { spec, cell: 0 };
  for (let lines = 1; lines <= MOST_LINES; lines++) {
    const broken = { ...spec, text: breakInto(spec.text, lines) };
    const grid = await getChart(broken);
    const cell = grid ? fitCell(grid) : 0;
    if (cell > best.cell) best = { spec: broken, cell };
    if (cell >= TEAR_LIMIT) break;
  }
  return best.spec;
}

/** Adds words, over more lines when one line would need stitches too small to sew. False when nothing could be added. */
export async function addWords(text: string, alphabet: AlphabetId) {
  const spec = { kind: 'text', text, alphabet, height: initialHeight(alphabet) } as const;
  // Someone's own lines stay as they are.
  return addChart(text.includes('\n') ? spec : await breakToFit(spec));
}

/** Adds words typed on the landing page. They replace the sample words, never someone's own, as one step to undo. */
export async function addFirstWords(text: string, alphabet: AlphabetId) {
  const { patterns: before, sewn } = useDesign.getState();
  const samples = before.every((p) => isSampleWords(p, sewn)) ? before : [];
  await addWords(text, alphabet);
  // The samples go last, so they stay when there was nothing to add, and undo brings them back.
  const { patterns } = useDesign.getState();
  const others = patterns.filter((p) => !samples.includes(p));
  if (others.length) useDesign.setState({ patterns: others });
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
  // Pushed back onto the card when the new letters reach over an edge.
  const place = { cell: pattern.cell, middle: middleOf(pattern, old) };
  patchPattern(id, { spec, ...fitOnCard(grid, pattern.angle ?? 0, place, cardSize(card), { smallest: CELL_LIMITS.min }) });
}

const middleOf = ({ x, y, cell }: Pattern, { cols, rows }: Pick<Grid, 'cols' | 'rows'>) => ({ x: x + (cols * cell) / 2, y: y + (rows * cell) / 2 });

/** Thread needs some card around it to hold on to. */
const EDGE_MM = 3;

type Shape = Pick<Grid, 'cols' | 'rows'>;

const isOnCard = ({ x, y, cell, angle = 0 }: Pick<Pattern, 'x' | 'y' | 'cell' | 'angle'>, { cols, rows }: Shape, card: CardSettings) =>
  isInside(boundsOf({ x, y, width: cols * cell, height: rows * cell }, angle), cardSize(card));

/** Where a piece goes to be on a card, as close as it can to where it is. */
const placeOn = (card: CardSettings, pattern: Pattern, before: Shape, shape = before) => {
  const place = { cell: pattern.cell, middle: middleOf(pattern, before) };
  return fitOnCard(shape, pattern.angle ?? 0, place, cardSize(card), { smallest: CELL_LIMITS.min, gap: EDGE_MM });
};

/**
 * Moves a piece that hangs over an edge back onto the card, as one step to undo. Words that are too long
 * for that go over more lines. False when they still do not fit, and then nothing changes.
 */
export async function putBack({ id }: Pattern) {
  const find = () => useDesign.getState().patterns.find((p) => p.id === id);
  const pattern = find();
  const grid = pattern && (await getChart(pattern.spec));
  if (!pattern || !grid) return false;
  const { card } = useDesign.getState();
  let next: Partial<Pattern> = placeOn(card, pattern, grid);
  if (!isOnCard({ ...pattern, ...next }, grid, card)) {
    if (pattern.spec.kind !== 'text') return false;
    const spec = await breakToFit(pattern.spec);
    const broken = await getChart(spec);
    if (!broken) return false;
    next = { spec, ...placeOn(card, pattern, grid, broken) };
    if (!isOnCard({ ...pattern, ...next }, broken, card)) return false;
  }
  // Changed or removed in the meantime.
  if (find() !== pattern) return false;
  useDesign.getState().checkpoint();
  useDesign.getState().patchPattern(id, next);
  return true;
}

/** Keeps a photo that was all on the card there, a little smaller when it has to be. */
function photoOn(photo: Photo, { width, height }: { width: number; height: number }): Photo {
  const scale = Math.min(1, (width * 0.94) / photo.width, (height * 0.94) / photoHeight(photo));
  const box = resizeFromCenter({ ...photo, height: photoHeight(photo) }, photo.width * scale);
  const inside = (at: number, length: number, room: number) => roundMm(Math.min(room - length, Math.max(0, at)));
  return { ...photo, width: box.width, x: inside(box.x, box.width, width), y: inside(box.y, box.height, height) };
}

/**
 * Gives the card another size or direction, as one step to undo. The design stays in the middle, and
 * what would hang over an edge now is moved back. True when something had to be moved back.
 */
export async function resizeCard(change: Pick<Partial<CardSettings>, 'size' | 'orientation'>) {
  const before = useDesign.getState().patterns;
  const grids = await Promise.all(before.map(({ spec }) => getChart(spec).catch(() => null)));
  const { card, photo, patterns, checkpoint } = useDesign.getState();
  const next = { ...card, ...change };
  const [from, to] = [cardSize(card), cardSize(next)];
  const [dx, dy] = [(to.width - from.width) / 2, (to.height - from.height) / 2];
  let isMoved = false;

  const placed = patterns.map((pattern) => {
    const shifted = { ...pattern, x: roundMm(pattern.x + dx), y: roundMm(pattern.y + dy) };
    const grid = grids[before.indexOf(pattern)];
    // What hung over an edge before was put there on purpose, or is already pointed out.
    if (!grid || !isOnCard(pattern, grid, card) || isOnCard(shifted, grid, next)) return shifted;
    isMoved = true;
    return { ...shifted, ...placeOn(next, shifted, grid) };
  });

  let placedPhoto = photo && { ...photo, x: roundMm(photo.x + dx), y: roundMm(photo.y + dy) };
  if (photo && placedPhoto) {
    const isWithin = (box: Photo, size: typeof from) => isInside({ ...box, height: photoHeight(box) }, size);
    if (isWithin(photo, from) && !isWithin(placedPhoto, to)) {
      placedPhoto = photoOn(placedPhoto, to);
      isMoved = true;
    }
  }

  checkpoint();
  useDesign.setState({ card: next, patterns: placed, photo: placedPhoto });
  return isMoved;
}

/** Moves a piece to the middle of the card, as one step to undo. */
export function centrePattern(pattern: Pattern, { cols, rows }: Pick<Grid, 'cols' | 'rows'>) {
  const { card, checkpoint, patchPattern } = useDesign.getState();
  const { width, height } = cardSize(card);
  checkpoint();
  patchPattern(pattern.id, { x: roundMm((width - cols * pattern.cell) / 2), y: roundMm((height - rows * pattern.cell) / 2) });
}

export function centrePhoto() {
  const { card, photo, checkpoint, patchPhoto } = useDesign.getState();
  if (!photo) return;
  const { width, height } = cardSize(card);
  checkpoint();
  patchPhoto({ x: (width - photo.width) / 2, y: (height - photoHeight(photo)) / 2 });
}

/** Space between a corner piece and the edges of the card. */
const CORNER_GAP_MM = 6;

export async function addMotif(motif: MotifId) {
  const spec: ChartSpec = { kind: 'motif', motif };
  if (!isCornerMotif(motif)) return void (await addChart(spec));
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
