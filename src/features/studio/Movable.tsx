'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import {
  type Box,
  type Corner,
  keepTurnedReachable,
  type Point,
  resizeFromCenter,
  resizeTurned,
  rotatePoint,
  snapAngle,
  snapToCenter,
  tidyAngle,
} from './geometry';
import styles from './Canvas.module.css';

const CORNERS: Corner[] = [
  { h: -1, v: -1 },
  { h: 1, v: -1 },
  { h: 1, v: 1 },
  { h: -1, v: 1 },
];

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export interface SnapState {
  snapX: boolean;
  snapY: boolean;
}

interface MovableProps {
  /** "photo", or the id of the pattern. */
  id: string;
  label: string;
  box: Box;
  /** Degrees clockwise around the middle of the box. The children are turned with it. */
  angle?: number;
  card: { width: number; height: number };
  widthLimits: { min: number; max: number };
  selected: boolean;
  /** Part of it hangs over an edge where that does not work. */
  offCard?: boolean;
  /** The tour talks about it. */
  pointed?: boolean;
  /** Millimetres per screen pixel, to keep handles the same size. */
  unit: number;
  toCard: (event: PointerEvent) => Point;
  onSelect: () => void;
  /** Lets go of it again. */
  onLeave: () => void;
  /** Called once before a change starts. */
  onStart: () => void;
  onChange: (box: Box) => void;
  /** Shows a handle for turning. */
  onTurn?: (angle: number) => void;
  onRemove: () => void;
  /** Opens the closest tool for this thing, on a double click. */
  onOpen?: () => void;
  onSnap: (snap: SnapState | null) => void;
  children: ReactNode;
}

/** What a drag is doing right now, so the drawing can say how far it got. */
type Doing = 'turn' | 'resize' | 'move' | null;

type Gesture = { from: Point; box: Box; angle: number; grip: Corner | 'turn' | null; moved: boolean };

const degreesTo = (point: Point, middle: Point) => (Math.atan2(point.y - middle.y, point.x - middle.x) * 180) / Math.PI;

/** The resize cursor closest to the direction a corner points in. */
function cursorOf({ h, v }: Corner, angle: number) {
  const direction = (degreesTo({ x: h, y: v }, { x: 0, y: 0 }) + angle + 360) % 180;
  return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][Math.round(direction / 45) % 4];
}

/** Words on a dark tile, upright and the same size at any zoom. */
function Readout({ at, angle, unit, text }: { at: Point; angle: number; unit: number; text: string }) {
  const width = text.length * 7.6 + 20;
  return (
    <g transform={`translate(${at.x} ${at.y}) rotate(${-angle}) scale(${unit})`} className={styles.readout}>
      <rect x={-width / 2} y="-13" width={width} height="26" rx="4" />
      <text textAnchor="middle" y="5">
        {text}
      </text>
    </g>
  );
}

/** A line that is sewn around the piece the tour talks about. */
function Pointer({ box, unit }: { box: Box; unit: number }) {
  const line = useRef<SVGRectElement>(null);
  useGSAP(() => {
    if (canAnimate()) gsap.from(line.current, { drawSVG: 0, duration: 0.8, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' });
  });
  const gap = 5 * unit;
  const around = { x: box.x - gap, y: box.y - gap, width: box.width + gap * 2, height: box.height + gap * 2, rx: gap };
  return (
    <g data-ui className={styles.pointer}>
      <rect {...around} />
      <rect {...around} ref={line} />
    </g>
  );
}

/** Something on the card that can be dragged, scaled by its corners, turned and moved with the keyboard. */
export function Movable(props: MovableProps) {
  const { id, label, box, angle = 0, onTurn, card, widthLimits, selected, offCard, pointed, unit, toCard } = props;
  const { onSelect, onLeave, onStart, onChange, onRemove, onOpen, onSnap, children } = props;
  const t = useTranslations('studio');
  const gesture = useRef<Gesture | null>(null);
  const [doing, setDoing] = useState<Doing>(null);
  const turning = doing === 'turn';
  const root = useRef<SVGGElement>(null);
  const shownAngle = useRef(angle);

  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const turnTo = (degrees: number) => `rotate(${degrees} ${middle.x} ${middle.y})`;

  // A turn made with a button, or undone, is shown turning. A dragged one already is.
  useGSAP(
    () => {
      const from = shownAngle.current;
      shownAngle.current = angle;
      root.current?.setAttribute('transform', turnTo(angle));
      const change = tidyAngle(angle - from);
      if (Math.abs(change) < 15 || gesture.current || !canAnimate()) return;
      const shown = { angle: angle - change };
      const show = () => root.current?.setAttribute('transform', turnTo(shown.angle));
      show();
      const tween = gsap.to(shown, { angle, duration: 0.45, ease: 'back.out(1.4)', onUpdate: show });
      return () => tween.kill();
    },
    { dependencies: [angle, box.x, box.y, box.width, box.height], revertOnUpdate: true },
  );

  // The handles pop out of the corners, which shows that they are there to be pulled.
  useGSAP(
    () => {
      if (!selected || !canAnimate()) return;
      gsap.from('[data-knob]', { scale: 0, transformOrigin: '50% 50%', duration: 0.32, ease: 'back.out(2.4)', stagger: 0.025, clearProps: 'all' });
    },
    { dependencies: [selected], scope: root, revertOnUpdate: true },
  );

  const begin = (event: PointerEvent<SVGElement>, grip: Gesture['grip']) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { from: toCard(event), box, angle, grip, moved: false };
    if (grip) setDoing(grip === 'turn' ? 'turn' : 'resize');
    onSelect();
  };

  const move = (event: PointerEvent<SVGElement>) => {
    const active = gesture.current;
    if (!active) return;
    const pointer = toCard(event);
    if (!active.moved) {
      if (Math.hypot(pointer.x - active.from.x, pointer.y - active.from.y) < unit * 3) return;
      active.moved = true;
      if (!active.grip) setDoing('move');
      onStart();
    }
    if (active.grip === 'turn') {
      const turned = degreesTo(pointer, middle) - degreesTo(active.from, middle);
      onTurn?.(snapAngle(active.angle + turned, event.shiftKey));
      return;
    }
    if (active.grip) {
      onChange(resizeTurned(active.box, active.angle, active.grip, pointer, widthLimits));
      return;
    }
    const dragged = {
      ...active.box,
      x: active.box.x + pointer.x - active.from.x,
      y: active.box.y + pointer.y - active.from.y,
    };
    const { x, y, snapX, snapY } = snapToCenter(keepTurnedReachable(dragged, active.angle, card), card);
    onSnap({ snapX, snapY });
    onChange({ ...dragged, x, y });
  };

  const end = () => {
    gesture.current = null;
    setDoing(null);
    onSnap(null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    const grow = event.key === '+' || event.key === '=' ? 1 : event.key === '-' ? -1 : 0;
    // A key that is held down is one change.
    const start = () => !event.repeat && onStart();
    if (arrow) {
      const step = event.shiftKey ? 5 : 1;
      const moved = { ...box, x: box.x + arrow[0] * step, y: box.y + arrow[1] * step };
      start();
      onChange(keepTurnedReachable(moved, angle, card));
    } else if (grow) {
      const width = Math.min(widthLimits.max, Math.max(widthLimits.min, box.width * (1 + grow * 0.05)));
      start();
      onChange(resizeFromCenter(box, width));
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      onRemove();
    } else if (event.key === 'Enter' || event.key === ' ') {
      onSelect();
    } else if (event.key === 'Escape') {
      onLeave();
    } else {
      return;
    }
    event.preventDefault();
  };

  const handle = 11 * unit;
  const reach = 30 * unit;

  // Above the box, or below it when that would leave the drawing. It stays on its side during a turn.
  const stem = 28 * unit;
  const side = useRef<-1 | 1>(-1);
  if (!turning) {
    const above = rotatePoint({ x: middle.x, y: box.y - stem }, middle, angle);
    const fits = above.x > 0 && above.x < card.width && above.y > 0 && above.y < card.height;
    side.current = fits ? -1 : 1;
  }
  const edge = side.current < 0 ? box.y : box.y + box.height;
  const knob = { x: middle.x, y: edge + stem * side.current };

  const size = t('size', { width: Math.round(box.width), height: Math.round(box.height) });
  const isSmallest = box.width <= widthLimits.min * 1.001;
  const isLargest = box.width >= widthLimits.max * 0.999;
  return (
    <g ref={root} transform={angle ? turnTo(angle) : undefined}>
      <g
        className={styles.movable}
        data-piece={id}
        tabIndex={0}
        role="button"
        aria-pressed={selected}
        aria-label={t('movable', { label })}
        onKeyDown={onKeyDown}
        onFocus={onSelect}
        onDoubleClick={onOpen}
        onPointerDown={(event) => begin(event, null)}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {children}
        <rect data-ui x={box.x} y={box.y} width={box.width} height={box.height} className={styles.hit} data-off={offCard || undefined} />
      </g>
      {pointed && !selected && <Pointer box={box} unit={unit} />}
      {selected && (
        <g data-ui className={styles.tools} data-doing={doing ?? undefined} data-off={offCard || undefined}>
          <rect x={box.x} y={box.y} width={box.width} height={box.height} className={styles.outlineBack} />
          <rect x={box.x} y={box.y} width={box.width} height={box.height} className={styles.outline} />
          {onTurn && (
            <g
              className={styles.turn}
              onPointerDown={(event) => begin(event, 'turn')}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
            >
              <line x1={knob.x} x2={knob.x} y1={edge} y2={knob.y} className={styles.stemBack} />
              <line x1={knob.x} x2={knob.x} y1={edge} y2={knob.y} className={styles.stem} />
              <circle cx={knob.x} cy={knob.y} r={reach / 2} fill="transparent" />
              <circle data-knob cx={knob.x} cy={knob.y} r={handle * 0.6} className={styles.knob} />
              {turning && <Readout at={{ x: knob.x, y: knob.y + 26 * unit * side.current }} angle={angle} unit={unit} text={`${angle}°`} />}
            </g>
          )}
          {CORNERS.map((corner) => {
            const x = corner.h > 0 ? box.x + box.width : box.x;
            const y = corner.v > 0 ? box.y + box.height : box.y;
            return (
              <g
                key={`${corner.h}${corner.v}`}
                style={{ cursor: cursorOf(corner, angle) }}
                className={styles.handle}
                onPointerDown={(event) => begin(event, corner)}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
              >
                <rect x={x - reach / 2} y={y - reach / 2} width={reach} height={reach} fill="transparent" />
                <rect data-knob x={x - handle / 2} y={y - handle / 2} width={handle} height={handle} className={styles.knob} />
              </g>
            );
          })}
          {(doing === 'resize' || (doing === 'move' && offCard)) && (
            <Readout
              // On the side without the handle for turning.
              at={{ x: middle.x, y: side.current < 0 ? box.y + box.height + 26 * unit : box.y - 26 * unit }}
              angle={angle}
              unit={unit}
              text={doing === 'move' ? t('offCard') : isSmallest ? t('smallest', { size }) : isLargest ? t('largest', { size }) : size}
            />
          )}
        </g>
      )}
    </g>
  );
}
