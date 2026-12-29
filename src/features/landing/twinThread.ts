import { EYE, GAP, HERO_HEIGHT, HERO_WIDTH, JOINTS } from './heroPlaces.ts';

/** The part of the street the thread can reach, in stitches from the fold and from the floor. */
export const THREAD_BOX = { x: -40, y: -98, width: 80, height: 46 };

/** A little longer than the way from needle to needle, so it hangs. When the heroes lean away from each other, it is pulled tight. */
const LENGTH = 67.4;
/** How high it flies on its way to the other needle. */
const THROW = 9;

/** How a hero stands: how far it is turned around its feet, in degrees, and how far it is off the floor, in percent of its height. */
export interface Stance {
  rotation: number;
  yPercent: number;
}

/** `pulled` is how far the end has come, `slack` how much of the spare thread hangs down, and `sway` how many stitches the middle is off to the side. */
export interface Thread {
  pulled: number;
  slack: number;
  sway: number;
}

export const STILL: Stance = { rotation: 0, yPercent: 0 };
export const HANGS: Thread = { pulled: 1, slack: 1, sway: 0 };

/** The eye of the needle on the back of a hero, from the fold and the floor. `side` is 1 for the one who points right and -1 for its twin. */
export function eyeOf(side: 1 | -1, { rotation, yPercent }: Stance): [number, number] {
  const angle = (rotation * Math.PI) / 180;
  const x = side * (EYE[0] - JOINTS.feet[0]);
  const y = EYE[1] - JOINTS.feet[1];
  const feet = -side * (GAP + HERO_WIDTH - JOINTS.feet[0]);
  return [feet + x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle) + (yPercent / 100) * HERO_HEIGHT];
}

/** One thread through both needles, as the path of an SVG. */
export function threadPath(first: Stance, second: Stance, { pulled, slack, sway }: Thread): string {
  if (pulled <= 0) return '';
  const [x, y] = eyeOf(1, first);
  const [goalX, goalY] = eyeOf(-1, second);
  const endX = x + (goalX - x) * pulled;
  const endY = y + (goalY - y) * pulled - THROW * Math.sin(Math.PI * pulled);
  const way = Math.hypot(endX - x, endY - y);
  // How deep a thread hangs that is a little longer than its way.
  const depth = slack * Math.sqrt(Math.max(0, (3 / 8) * way * (LENGTH * pulled - way)));
  return `M${[x, y].map(short)}Q${[(x + endX) / 2 + sway, (y + endY) / 2 + 2 * depth].map(short)} ${[endX, endY].map(short)}`;
}

const short = (value: number) => +value.toFixed(2);
