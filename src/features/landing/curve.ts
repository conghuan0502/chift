/** How many straight steps a curve is measured in. Enough to be within a tenth of a pixel, and for a needle to turn smoothly. */
const STEPS = 32;

const short = (value: number) => +value.toFixed(2);

/**
 * A line that knows where it is after any length. The browser can tell that too, with getPointAtLength, but it measures
 * the whole path again every time, and a needle asks twice for every frame.
 */
export function startCurve(startX: number, startY: number) {
  const xs = [startX];
  const ys = [startY];
  /** How long the line is up to each of those points. */
  const lengths = [0];
  let path = `M${short(startX)} ${short(startY)}`;

  const step = (x: number, y: number) => {
    const last = xs.length - 1;
    lengths.push(lengths[last] + Math.hypot(x - xs[last], y - ys[last]));
    xs.push(x);
    ys.push(y);
  };

  return {
    /** A curve with two handles, as C in a path. */
    to(x1: number, y1: number, x2: number, y2: number, x: number, y: number) {
      const [fromX, fromY] = [xs[xs.length - 1], ys[ys.length - 1]];
      for (let i = 1; i <= STEPS; i++) {
        const t = i / STEPS;
        const rest = 1 - t;
        const [a, b, c, d] = [rest ** 3, 3 * rest * rest * t, 3 * rest * t * t, t ** 3];
        step(a * fromX + b * x1 + c * x2 + d * x, a * fromY + b * y1 + c * y2 + d * y);
      }
      path += `C${[x1, y1, x2, y2, x, y].map(short).join(' ')}`;
    },
    /** Half of an oval, clockwise: down around the right side, or up around the left one when `high` is negative. */
    halfRound(wide: number, high: number) {
      const [fromX, fromY] = [xs[xs.length - 1], ys[ys.length - 1]];
      for (let i = 1; i <= STEPS; i++) {
        const angle = (Math.PI * i) / STEPS;
        step(fromX + Math.sign(high) * wide * Math.sin(angle), fromY + high * (1 - Math.cos(angle)));
      }
      path += `A${short(wide)} ${short(Math.abs(high))} 0 0 1 ${short(fromX)} ${short(fromY + 2 * high)}`;
    },
    /** For the d of a path. */
    path: () => path,
    length: () => lengths[lengths.length - 1],
    /** The point after so much of the line. Before the start and past the end it is the nearest one. */
    at(length: number): [number, number] {
      let low = 0;
      let high = lengths.length - 1;
      if (length <= 0) return [xs[0], ys[0]];
      if (length >= lengths[high]) return [xs[high], ys[high]];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (lengths[middle] <= length) low = middle;
        else high = middle;
      }
      const share = (length - lengths[low]) / (lengths[high] - lengths[low]);
      return [xs[low] + (xs[high] - xs[low]) * share, ys[low] + (ys[high] - ys[low]) * share];
    },
  };
}

export type Curve = ReturnType<typeof startCurve>;
