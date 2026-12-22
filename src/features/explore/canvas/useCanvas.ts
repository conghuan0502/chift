'use client';

import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { canAnimate, gsap } from '@/lib/gsap';
import { CELL, type Range, reveal, type Size, type View, visible, widen, zoomAt } from './lattice';

/** Enough places for the server to draw before the window has been measured. */
const START: Range = { left: -3, right: 3, top: -2, bottom: 2 };
/** Pixels the pointer may slip and still count as a click. */
const SLIP = 5;
const SQUARE = 28;

const isSame = (a: Range, b: Range) => a.left === b.left && a.right === b.right && a.top === b.top && a.bottom === b.bottom;

type Point = { x: number; y: number };

/** Dragging, throwing, scrolling and pinching a canvas without edges. */
export function useCanvas() {
  const stage = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ x: 0, y: 0, zoom: 1 });
  const size = useRef<Size>({ width: 0, height: 0 });
  const [range, setRange] = useState(START);
  const [zoom, setZoom] = useState(1);
  const [ready, setReady] = useState(false);

  // Moving only touches styles. React hears about it when other places come into view.
  const show = (next: View) => {
    view.current = next;
    const squares = SQUARE * next.zoom;
    if (world.current) world.current.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.zoom})`;
    if (stage.current) {
      stage.current.style.backgroundSize = `${squares}px ${squares}px`;
      stage.current.style.backgroundPosition = `${size.current.width / 2 + next.x}px ${size.current.height / 2 + next.y}px`;
    }
    const places = widen(visible(next, size.current));
    setRange((was) => (isSame(was, places) ? was : places));
    setZoom(next.zoom);
  };

  const glide = useRef<gsap.core.Tween>(null);
  const stop = () => {
    glide.current?.kill();
  };
  const moveTo = (target: Point, duration = 0.5) => {
    stop();
    if (!canAnimate()) return show({ ...view.current, ...target });
    const at = { x: view.current.x, y: view.current.y };
    glide.current = gsap.to(at, { ...target, duration, ease: 'power3.out', onUpdate: () => show({ ...view.current, ...at }) });
  };
  const zoomTo = (wanted: number) => {
    stop();
    const target = zoomAt(view.current, wanted).zoom;
    if (!canAnimate()) return show(zoomAt(view.current, target));
    const at = { zoom: view.current.zoom };
    glide.current = gsap.to(at, { zoom: target, duration: 0.4, onUpdate: () => show(zoomAt(view.current, at.zoom)) });
  };

  const latest = useRef({ show, stop });
  latest.current = { show, stop };

  useLayoutEffect(() => {
    const box = stage.current!;
    const measure = () => {
      const first = !size.current.width;
      size.current = { width: box.clientWidth, height: box.clientHeight };
      // Small windows start further back, so more than one card shows.
      latest.current.show(first && box.clientWidth < 700 ? { ...view.current, zoom: 0.56 } : view.current);
    };
    measure();
    setReady(true);
    const observer = new ResizeObserver(measure);
    observer.observe(box);

    const onWheel = (event: WheelEvent) => {
      // React cannot stop the browser from zooming or going back a page, so this is a plain listener.
      event.preventDefault();
      latest.current.stop();
      const unit = event.deltaMode === 1 ? 32 : 1;
      if (event.ctrlKey || event.metaKey) {
        const rect = box.getBoundingClientRect();
        const point = { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
        const notch = gsap.utils.clamp(-60, 60, event.deltaY * unit);
        latest.current.show(zoomAt(view.current, view.current.zoom * Math.exp(-notch / 240), point));
      } else {
        const sideways = event.shiftKey && !event.deltaX;
        const x = view.current.x - (sideways ? event.deltaY : event.deltaX) * unit;
        const y = view.current.y - (sideways ? 0 : event.deltaY) * unit;
        latest.current.show({ ...view.current, x, y });
      }
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer.disconnect();
      box.removeEventListener('wheel', onWheel);
      latest.current.stop();
    };
  }, []);

  const fingers = useRef(new Map<number, Point>());
  const start = useRef<Point>({ x: 0, y: 0 });
  const dragged = useRef(false);
  const trail = useRef<(Point & { time: number })[]>([]);
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    stop();
    if (!fingers.current.size) {
      dragged.current = false;
      start.current = { x: event.clientX, y: event.clientY };
    }
    trail.current = [];
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };

  const onPointerMove = (event: PointerEvent) => {
    const before = fingers.current.get(event.pointerId);
    if (!before) return;
    const now = { x: event.clientX, y: event.clientY };
    if (!dragged.current) {
      if (fingers.current.size === 1 && Math.hypot(now.x - start.current.x, now.y - start.current.y) < SLIP) return;
      dragged.current = true;
      setDragging(true);
    }
    // Keeps the drag going outside the window. The click then no longer lands on a card.
    const box = stage.current!;
    if (!box.hasPointerCapture(event.pointerId)) box.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, now);

    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const rect = box.getBoundingClientRect();
      const middle = (a: Point) => ({ x: (a.x + other.x) / 2 - rect.left - rect.width / 2, y: (a.y + other.y) / 2 - rect.top - rect.height / 2 });
      const [from, to] = [middle(before), middle(now)];
      const spread = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y));
      const zoomed = zoomAt(view.current, view.current.zoom * spread, from);
      show({ ...zoomed, x: zoomed.x + to.x - from.x, y: zoomed.y + to.y - from.y });
    } else {
      show({ ...view.current, x: view.current.x + now.x - before.x, y: view.current.y + now.y - before.y });
      trail.current = [...trail.current.filter(({ time }) => event.timeStamp - time < 90), { ...now, time: event.timeStamp }];
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!fingers.current.delete(event.pointerId) || fingers.current.size) return;
    setDragging(false);
    if (!dragged.current || event.type === 'pointercancel' || !canAnimate()) return;
    const recent = trail.current.filter(({ time }) => event.timeStamp - time < 90);
    const [first, last] = [recent[0], recent.at(-1)];
    if (!first || !last || last.time - first.time < 8) return;
    const throwBy = (a: number, b: number) => gsap.utils.clamp(-900, 900, ((b - a) / (last.time - first.time)) * 260);
    moveTo({ x: view.current.x + throwBy(first.x, last.x), y: view.current.y + throwBy(first.y, last.y) }, 1.1);
  };

  return {
    stage,
    world,
    range,
    zoom,
    ready,
    dragging,
    zoomTo,
    /** Places that show at this moment, without the spare ones around them. */
    showing: () => visible(view.current, size.current),
    bringIn: (column: number, row: number) => {
      const target = reveal(view.current, size.current, column, row);
      if (target.x !== view.current.x || target.y !== view.current.y) moveTo(target);
    },
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onDragStart: (event: { preventDefault: () => void }) => event.preventDefault(),
      onClickCapture: (event: { stopPropagation: () => void; detail: number }) => {
        if (dragged.current && event.detail) event.stopPropagation();
      },
    },
  };
}

export const placeStyle = (column: number, row: number) => ({
  left: (column - 0.5) * CELL.width,
  top: (row - 0.5) * CELL.height,
  width: CELL.width,
  height: CELL.height,
});
