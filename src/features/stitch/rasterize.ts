import { type Alphabet, alphabetOf } from './alphabets';
import { chartFromPixels, type Ink } from './chart';
import { chartInWorker } from './chartInWorker';
import { loadFont } from './fonts';
import { trimGrid } from './grid';
import { motifGrid } from './motifs';
import { unpackGrid } from './packed';
import { READY_CHARTS } from './readyCharts';
import type { ChartSpec, Grid } from './types';

const PIXELS_PER_STITCH = 6;
const LINE_HEIGHT = 1.15;

type TextSpec = Extract<ChartSpec, { kind: 'text' }>;

function createContext(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser cannot draw the pattern.');
  return context;
}

const fontOf = ({ weight = 400, family }: Alphabet, size: number) => `${weight} ${size}px ${family}`;

/** Font size in pixels that gives the requested number of stitches. */
function fontSizeFor(spec: TextSpec, context: CanvasRenderingContext2D) {
  const alphabet = alphabetOf(spec.alphabet);
  if (alphabet.kind === 'pixel') return alphabet.unitsPerEm * PIXELS_PER_STITCH;
  context.font = fontOf(alphabet, 100);
  const capital = context.measureText('H').actualBoundingBoxAscent;
  return (spec.height * PIXELS_PER_STITCH * 100) / capital;
}

function drawInk(spec: TextSpec): Ink {
  const alphabet = alphabetOf(spec.alphabet);
  const snap = (px: number) => Math.ceil(px / PIXELS_PER_STITCH) * PIXELS_PER_STITCH;
  const lines = spec.text.normalize('NFC').split('\n');

  const probe = createContext(1, 1);
  const size = fontSizeFor(spec, probe);
  probe.font = fontOf(alphabet, size);
  const widest = Math.max(...lines.map((line) => probe.measureText(line).width));

  const pad = snap(size);
  const lineStep = snap(size * LINE_HEIGHT);
  const width = snap(widest) + pad * 2;
  const height = pad * 2 + lineStep * lines.length;

  const context = createContext(width, height);
  context.font = fontOf(alphabet, size);
  if (alphabet.kind === 'pixel') context.fontKerning = 'none';
  lines.forEach((line, i) => context.fillText(line, pad, pad + lineStep * i + snap(size * 0.8)));

  const { data } = context.getImageData(0, 0, width, height);
  const pixels = new Uint8Array(width * height);
  for (let i = 0; i < pixels.length; i++) pixels[i] = data[i * 4 + 3] > 127 ? 1 : 0;

  // Thinning reads neighbours, so the border has to stay empty.
  for (let x = 0; x < width; x++) pixels[x] = pixels[(height - 1) * width + x] = 0;
  for (let y = 0; y < height; y++) pixels[y * width] = pixels[y * width + width - 1] = 0;
  return { width, height, pixels, scale: PIXELS_PER_STITCH };
}

async function rasterize(spec: ChartSpec): Promise<Grid | null> {
  if (spec.kind === 'motif') return motifGrid(spec.motif);
  if (!spec.text.trim()) return null;
  const alphabet = alphabetOf(spec.alphabet);
  await loadFont(fontOf(alphabet, 40), spec.text);
  const ink = drawInk(spec);
  return alphabet.kind === 'pixel' ? trimGrid(chartFromPixels(ink)) : chartInWorker(ink);
}

const keyOf = (spec: ChartSpec) =>
  spec.kind === 'motif' ? spec.motif : `${spec.alphabet}|${spec.height}|${spec.text}`;

const CACHE_LIMIT = 80;
const cache = new Map<string, Promise<Grid | null>>();
const settled = new Map<string, Grid | null>();

/** `npm run charts` reads the charts of a page from here, and has all of them drawn again. */
const tools = globalThis as { chiftCharts?: typeof settled; chiftRedraw?: boolean };
const isDev = process.env.NODE_ENV === 'development';
if (isDev) tools.chiftCharts = settled;

/** Words the site itself shows were drawn beforehand, which also saves loading their font. */
function readyChart(key: string) {
  const packed = Object.hasOwn(READY_CHARTS, key) && !(isDev && tools.chiftRedraw) ? READY_CHARTS[key] : null;
  return packed ? Promise.resolve(unpackGrid(packed)) : null;
}

/** The finished chart if it was generated before, otherwise undefined. */
export const peekChart = (spec: ChartSpec) => settled.get(keyOf(spec));

/** Generates a chart, or returns the one made earlier for the same words. */
export function getChart(spec: ChartSpec): Promise<Grid | null> {
  const key = keyOf(spec);
  const hit = cache.get(key);
  if (hit) return hit;

  const chart = readyChart(key) ?? rasterize(spec);
  cache.set(key, chart);
  chart.then(
    (grid) => settled.set(key, grid),
    () => cache.delete(key),
  );
  for (const old of cache.keys()) {
    if (cache.size <= CACHE_LIMIT) break;
    cache.delete(old);
    settled.delete(old);
  }
  return chart;
}
