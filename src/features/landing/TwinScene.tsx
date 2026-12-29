'use client';

import { type CSSProperties, type RefObject, useLayoutEffect, useRef } from 'react';
import { canAnimate } from '@/lib/gsap';
import { type HeroPainter, heroPainter } from './heroPaint';
import { GAP, HERO_HEIGHT, HERO_WIDTH } from './heroPlaces';
import styles from './Twin.module.css';
import { HERO, PARTS } from './twinHeroes';
import { HANGS, STILL, THREAD_BOX, threadPath } from './twinThread';
import { useTwinMotion } from './useTwinMotion';

/** In stitches. As wide as the picture of the street, which the heroes stand in front of. */
const WIDTH = 222;
const HEIGHT = 116;
/** Where they stand. */
const FLOOR = 110;
const MIDDLE = WIDTH / 2;
/** From the tip of the finger to the middle of the feet. */
const REACH = 54;
const SHADOW = { width: 52, height: 7.2 };

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;
/** Places something inside something else, both in stitches. */
const placed = ({ x, y, width, height }: Box, inside: { width: number; height: number }): CSSProperties => ({
  left: percent(x, inside.width),
  top: percent(y, inside.height),
  width: percent(width, inside.width),
  height: percent(height, inside.height),
});

const STAGE = { width: WIDTH, height: HEIGHT };
/** The twin turns around its left edge, which is the fold, half way between the two fingers. */
const TWIN = { x: MIDDLE, y: FLOOR - HERO_HEIGHT, width: GAP + HERO_WIDTH, height: HERO_HEIGHT };
const { x: threadX, y: threadY, width: threadWidth, height: threadHeight } = THREAD_BOX;
/** From dark to light: its outline, the thread, and the twist in it. */
const STRANDS = [styles.outline, undefined, styles.twist];

/** Topstitch, twice, with one thread through both needles. The street behind them is in Twin.tsx. */
export function TwinScene({ section }: { section: RefObject<HTMLElement | null> }) {
  const stage = useRef<HTMLDivElement>(null);
  const painter = useRef<HeroPainter>(null);

  // Before the motion, which starts with an empty street.
  useLayoutEffect(() => {
    const root = stage.current!;
    const heroes = heroPainter(root.querySelector('[data-twin="first"]')!, root.querySelector('[data-twin="second"]')!, canAnimate() ? 0 : Infinity);
    painter.current = heroes;
    const observer = new ResizeObserver(() => heroes.fit());
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useTwinMotion(section, (seconds) => painter.current?.sew(seconds));

  return (
    <div ref={stage} className={styles.heroes} aria-hidden>
      {[MIDDLE - REACH, MIDDLE + REACH].map((x) => (
        <span key={x} data-shadow className={styles.shadow} style={placed({ x: x - SHADOW.width / 2, y: FLOOR - 0.5 - SHADOW.height / 2, ...SHADOW }, STAGE)} />
      ))}
      {/* First, so it is behind the other one until it unfolds. */}
      <div data-twin="second" style={placed(TWIN, STAGE)}>
        <Hero mirrored style={placed({ x: GAP, y: 0, width: HERO_WIDTH, height: HERO_HEIGHT }, TWIN)} />
      </div>
      <div data-twin="first" style={placed({ x: MIDDLE - GAP - HERO_WIDTH, y: FLOOR - HERO_HEIGHT, width: HERO_WIDTH, height: HERO_HEIGHT }, STAGE)}>
        <Hero style={{ inset: 0 }} />
      </div>
      <svg
        className={styles.thread}
        style={placed({ x: MIDDLE + threadX, y: FLOOR + threadY, width: threadWidth, height: threadHeight }, STAGE)}
        viewBox={`${threadX} ${threadY} ${threadWidth} ${threadHeight}`}
        fill="none"
        strokeLinecap="round"
      >
        {STRANDS.map((strand, i) => (
          <path key={i} data-thread className={strand} d={threadPath(STILL, STILL, HANGS)} />
        ))}
      </svg>
    </div>
  );
}

function Hero({ mirrored, style }: { mirrored?: boolean; style: CSSProperties }) {
  return (
    <div data-hero style={style}>
      {PARTS.map((name) => {
        const { box } = HERO[name];
        const x = mirrored ? HERO_WIDTH - box.x - box.width : box.x;
        return <canvas key={name} data-part={name} style={placed({ ...box, x }, { width: HERO_WIDTH, height: HERO_HEIGHT })} />;
      })}
    </div>
  );
}
