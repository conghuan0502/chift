import { legEnds } from '@/features/stitch/paths';
import type { Leg } from '@/features/stitch/sequence';
import { shade } from '@/lib/color';
import { HERO, type HeroPart, PARTS, type PartName, type Patch } from './twinHeroes';

/** Seconds until the last colour of the hero is sewn. All colours start together, and small ones are done sooner. */
export const SEWING = 1.3;
const secondsFor = (squares: unknown[]) => Math.min(SEWING, Math.max(0.4, squares.length / 250));

/** More dots than this for one pixel cannot be seen. */
const SHARPEST = 3;

export interface HeroPainter {
  /** Makes the heroes as sharp as the screen, and shows again what was there. */
  fit: () => void;
  /** Shows the first hero after so many seconds of sewing. The twin is always finished. */
  sew: (seconds: number) => void;
}

/**
 * Draws the heroes on one canvas for every part that moves. The browser can turn a finished canvas without drawing it again,
 * which it cannot do with thousands of threads in an SVG. Every part is drawn once, before it can be seen. Sewing uncovers it.
 */
export function heroPainter(first: Element, twin: Element, seconds: number): HeroPainter {
  const canvasOf = (hero: Element, name: PartName) => hero.querySelector<HTMLCanvasElement>(`[data-part="${name}"]`)!;
  const parts = PARTS.map((name) => partPainter(HERO[name], canvasOf(first, name), canvasOf(twin, name)));
  let shown = seconds;
  return {
    fit() {
      for (const part of parts) part.fit(shown);
    },
    sew(now) {
      shown = now;
      for (const part of parts) part.sew(now);
    },
  };
}

function partPainter({ patches, box }: HeroPart, canvas: HTMLCanvasElement, twin: HTMLCanvasElement) {
  const context = canvas.getContext('2d')!;
  /** The squares of every colour, in the order they are sewn. */
  const colors = patches.map(({ legs }) => legs.filter(({ over }) => !over));
  let picture: HTMLCanvasElement | null = null;
  let sewn: number[] = [];
  let finished = false;

  const sew = (seconds: number) => {
    if (!picture || finished) return;
    if (colors.every((squares) => seconds >= secondsFor(squares))) {
      // With the ends of the threads, which reach over the edge of the squares.
      context.drawImage(picture, 0, 0);
      finished = true;
      return;
    }
    const across = canvas.width / box.width;
    const down = canvas.height / box.height;
    colors.forEach((squares, i) => {
      const count = Math.floor(squares.length * Math.min(1, seconds / secondsFor(squares)));
      for (const { row, col } of squares.slice(sewn[i], count)) {
        // On whole pixels, so there is no line between two squares.
        const x = Math.round((col - box.x) * across);
        const y = Math.round((row - box.y) * down);
        const width = Math.round((col + 1 - box.x) * across) - x;
        const height = Math.round((row + 1 - box.y) * down) - y;
        context.drawImage(picture!, x, y, width, height, x, y, width, height);
      }
      sewn[i] = count;
    });
  };

  return {
    sew,
    fit(seconds: number) {
      const sharpness = Math.min(SHARPEST, window.devicePixelRatio);
      const width = Math.round(canvas.offsetWidth * sharpness);
      const height = Math.round(canvas.offsetHeight * sharpness);
      if (!width || (picture?.width === width && picture.height === height)) return;
      picture = drawn(patches, box, width, height);
      // A new size also empties a canvas.
      for (const each of [canvas, twin]) Object.assign(each, { width, height });
      const mirror = twin.getContext('2d')!;
      mirror.setTransform(-1, 0, 0, 1, width, 0);
      mirror.drawImage(picture, 0, 0);
      sewn = colors.map(() => 0);
      finished = false;
      sew(seconds);
    },
  };
}

/** A whole part. The stitches look like those of StitchArt. */
function drawn(patches: Patch[], box: HeroPart['box'], width: number, height: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d')!;
  context.setTransform(width / box.width, 0, 0, height / box.height, (-box.x * width) / box.width, (-box.y * height) / box.height);
  context.lineCap = 'round';

  const stroke = (path: Path2D, style: string, thickness: number, x = 0, y = 0) => {
    context.strokeStyle = style;
    context.lineWidth = thickness;
    context.translate(x, y);
    context.stroke(path);
    context.translate(-x, -y);
  };
  const pathOf = (legs: Leg[]) => {
    const path = new Path2D();
    for (const leg of legs) {
      const { x1, y1, x2, y2 } = legEnds(leg);
      path.moveTo(x1, y1);
      path.lineTo(x2, y2);
    }
    return path;
  };

  // The cloth under all colours first. Its squares are a little larger, which closes the hairline between them.
  for (const { color, legs } of patches) {
    context.fillStyle = color;
    for (const { row, col, over } of legs) if (!over) context.fillRect(col - 0.04, row - 0.04, 1.08, 1.08);
  }
  for (const { color, legs } of patches) {
    const under = pathOf(legs.filter((leg) => !leg.over));
    const over = pathOf(legs.filter((leg) => leg.over));
    const dark = shade(color, -0.28);
    stroke(under, 'rgb(0 0 0 / 0.2)', 0.44, 0.05, 0.1);
    stroke(over, 'rgb(0 0 0 / 0.2)', 0.44, 0.05, 0.1);
    stroke(under, dark, 0.42);
    stroke(under, color, 0.32);
    stroke(over, dark, 0.42);
    stroke(over, color, 0.33);
    stroke(over, shade(color, 0.3), 0.07, 0.03, -0.05);
  }
  return canvas;
}
