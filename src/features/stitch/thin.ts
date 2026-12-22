/** Neighbour offsets clockwise from north: [dx, dy]. */
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const;

/**
 * Zhang-Suen thinning. Reduces ink to a one pixel wide centre line, so hairline
 * strokes survive when a letter is reduced to a handful of stitches.
 * The outermost pixel border of `ink` must be empty.
 */
export function skeletonize(ink: Uint8Array, width: number): Uint8Array {
  const out = ink.slice();
  const offsets = RING.map(([dx, dy]) => dy * width + dx);
  let active: number[] = [];
  out.forEach((value, i) => value && active.push(i));

  for (let changed = true; changed; ) {
    changed = false;
    for (const pass of [0, 1]) {
      const remove: number[] = [];
      for (const i of active) {
        const [n, ne, e, se, s, sw, w, nw] = offsets.map((o) => out[i + o]);
        const ring = [n, ne, e, se, s, sw, w, nw];
        const neighbours = n + ne + e + se + s + sw + w + nw;
        if (neighbours < 2 || neighbours > 6) continue;
        let transitions = 0;
        for (let k = 0; k < 8; k++) if (!ring[k] && ring[(k + 1) % 8]) transitions++;
        if (transitions !== 1) continue;
        if (pass === 0 ? n * e * s || e * s * w : n * e * w || n * s * w) continue;
        remove.push(i);
      }
      for (const i of remove) out[i] = 0;
      if (remove.length) {
        changed = true;
        active = active.filter((i) => out[i]);
      }
    }
  }
  return out;
}

/** True when clearing the centre keeps its eight neighbours connected. */
export function isRemovable(ring: number[]): boolean {
  // Yokoi connectivity number for 8-connected shapes, over [n, ne, e, se, s, sw, w, nw].
  let connectivity = 0;
  for (const k of [0, 2, 4, 6]) {
    const a = 1 - ring[k];
    const b = 1 - ring[k + 1];
    const c = 1 - ring[(k + 2) % 8];
    connectivity += a - a * b * c;
  }
  return connectivity === 1;
}

export const ringOf = (on: (x: number, y: number) => boolean, x: number, y: number) =>
  RING.map(([dx, dy]) => (on(x + dx, y + dy) ? 1 : 0));
