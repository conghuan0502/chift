import { gsap } from '@/lib/gsap';
import { SCRUB } from '@/lib/gsapPlugins/scrollTrigger';

/** Where the edge of the cloth lies once it is sewn. Everything here is in pixels from the top of the drawing. */
const TAUT = 12;
/** How much lower it hangs before that, in folds. Together less than --lip in Cloth.module.css, or the straight top of the next section shows. */
const LOOSE = 38;
const FOLD = 12;
/** The cloth gives a little between two stitches that are tight. */
const GIVE = 5;
/** How far the seam is inside the edge. */
const SEAM = 17;
/** About how wide a fold is. */
const WIDE = 100;
/** How long the needle is, see Cloth.tsx. */
const NEEDLE = 74;

const { clamp, interpolate } = gsap.utils;

/**
 * Draws a cloth over the section above it. Its edge hangs loose, until a needle comes back from the right and hems it.
 * `onPass` is told which part of the screen the needle just went over, from right to left.
 */
export function hemCloth(cloth: SVGSVGElement, onPass: (from: number, to: number) => void) {
  const shades = cloth.querySelectorAll('[data-shade]');
  const [green, seam] = ['green', 'seam'].map((part) => cloth.querySelector(`[data-${part}]`)!);
  const sewn = cloth.querySelector('[data-sewn]')!;
  const needle = cloth.querySelector('[data-needle]')!;

  let wide = 0;
  let low = 0;
  const measure = () => {
    ({ width: wide, height: low } = cloth.getBoundingClientRect());
  };

  measure();
  /** Folds from edge to edge, and between them the places where the needle pulls the cloth tight. In another window size they only get wider or narrower. */
  const folds = clamp(4, 16, Math.round(wide / WIDE));
  const knots = Array.from({ length: folds + 1 }, (_, i) => ({ part: i / folds, hangs: LOOSE + (i % 2 ? FOLD : -FOLD), tight: 0 }));
  const pulls = knots.map((knot) => gsap.to(knot, { tight: 1, duration: 1.4, ease: 'elastic.out(1, 0.38)', paused: true, onUpdate: () => wake() }));

  /** The edge from left to right, or a line that follows it from further in. */
  const edge = (inside: number) => {
    const at = knots.map(({ part, hangs, tight }) => ({ x: part * wide, y: TAUT + inside + interpolate(hangs, 0, tight), tight }));
    return at.reduce((path, { x, y, tight }, i) => {
      if (!i) return `M${x} ${y}`;
      const from = at[i - 1];
      const give = GIVE * clamp(0, 1, Math.min(from.tight, tight));
      const third = (x - from.x) / 3;
      return `${path}C${from.x + third} ${from.y + give} ${x - third} ${y + give} ${x} ${y}`;
    }, '');
  };
  /** How low the seam is at a place, near enough for the needle. */
  const seamAt = (x: number) => {
    const along = clamp(0, folds - 0.001, (x / wide) * folds);
    const i = Math.floor(along);
    const [a, b] = [knots[i], knots[i + 1]].map(({ hangs, tight }) => interpolate(hangs, 0, tight));
    return TAUT + SEAM + interpolate(a, b, along - i);
  };

  /** How far the needle got. It only goes forward, like the one that ties the posts: back up the page the cloth stays hemmed. */
  let furthest = 0;
  const needleAt = () => interpolate(wide + 20, -NEEDLE - 20, furthest);

  const draw = () => {
    const line = edge(0);
    shades.forEach((shade) => shade.setAttribute('d', line));
    green.setAttribute('d', `${line}V${low}H0Z`);
    seam.setAttribute('d', edge(SEAM));
    const x = needleAt();
    sewn.setAttribute('x', String(x));
    // It rocks, because it goes in and out of the cloth.
    needle.setAttribute('transform', `translate(${x} ${seamAt(x)}) rotate(${180 + 7 * Math.sin(x / 26)})`);
    needle.setAttribute('visibility', furthest > 0 && furthest < 1 ? 'visible' : 'hidden');
  };
  // Many knots move at once, and the cloth is drawn once for all of them.
  let awake = false;
  const tick = () => {
    awake = false;
    gsap.ticker.remove(tick);
    draw();
  };
  const wake = () => {
    if (awake) return;
    awake = true;
    gsap.ticker.add(tick);
  };

  const reach = (reached: number) => {
    if (reached <= furthest) return;
    const from = needleAt();
    furthest = reached;
    const to = needleAt();
    knots.forEach(({ part }, i) => {
      if (part * wide >= to && pulls[i].paused() && !pulls[i].progress()) pulls[i].play();
    });
    onPass(from, to);
    wake();
  };

  draw();
  const coming = { part: 0 };
  gsap.to(coming, {
    part: 1,
    ease: 'none',
    onUpdate: () => reach(coming.part),
    scrollTrigger: {
      trigger: cloth,
      start: 'top 96%',
      end: 'top 22%',
      scrub: SCRUB,
      onRefresh: () => {
        measure();
        wake();
      },
    },
  });

  return () => gsap.ticker.remove(tick);
}
