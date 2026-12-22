'use client';

import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import type { Box, Point } from '@/features/studio/geometry';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { centreOn, keepOnCard, type Limits, middleOf, unitsPerPixel, zoomAt } from './camera';

const BUTTON_ZOOM = 1.5;
const DRAG_PX = 4;

interface CameraOptions {
  svg: RefObject<SVGSVGElement | null>;
  /** What is shown until someone zooms or drags. */
  base: Box;
  /** Where zooming in goes, which is where the needle is. */
  focus: Point;
  limits: Limits;
  card: { width: number; height: number };
  /** Extra room around the card, for a card that is turned. */
  margin: number;
  /** Another view starts without zoom. */
  view: string;
  enabled: boolean;
}

interface Adjustment {
  view: string;
  zoom: number;
  /** Set once the card was dragged. The view then stays there instead of following the needle. */
  free: Box | null;
}

const toViewBox = ({ x, y, width, height }: Box) => [x, y, width, height].map((n) => Math.round(n * 100) / 100).join(' ');

/** Moves the view with the needle, and lets people zoom and look around. */
export function useCamera({ svg, base, focus, limits, card, margin, view, enabled }: CameraOptions) {
  const [stored, setAdjustment] = useState<Adjustment>({ view, zoom: 1, free: null });
  const { zoom, free } = stored.view === view ? stored : { zoom: 1, free: null };

  const box = free ?? (zoom === 1 ? base : centreOn({ ...base, width: base.width / zoom, height: base.height / zoom }, focus));
  const viewBox = toViewBox(box);
  const initial = useRef(viewBox);
  const touching = useRef(false);
  const quick = useRef(false);

  useGSAP(() => {
    // Fingers set the view directly.
    if (touching.current) return;
    gsap.to(svg.current, { attr: { viewBox }, duration: canAnimate() ? (quick.current ? 0.35 : 0.7) : 0, ease: 'power2.out', overwrite: true });
    quick.current = false;
  }, [viewBox]);

  /** What is on screen now, also halfway through a movement. */
  const shown = (): Box => {
    const { x, y, width, height } = svg.current!.viewBox.baseVal;
    return { x, y, width, height };
  };

  const zoomBy = (factor: number) => {
    quick.current = true;
    if (free) setAdjustment({ view, zoom, free: zoomAt(free, factor, middleOf(free), limits) });
    else setAdjustment({ view, zoom: Math.min(base.width / limits.min, Math.max(base.width / limits.max, zoom * factor)), free: null });
  };
  const latestZoom = useRef(zoomBy);
  useEffect(() => {
    latestZoom.current = zoomBy;
  });

  useEffect(() => {
    const node = svg.current;
    if (!node || !enabled) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      // Mouse wheels count in big steps or lines, trackpads in small ones.
      const pixels = event.deltaMode === 1 ? event.deltaY * 30 : event.deltaY;
      latestZoom.current(Math.exp(-Math.max(-120, Math.min(120, pixels)) * (event.ctrlKey ? 0.01 : 0.0025)));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [svg, enabled]);

  const pointers = useRef(new Map<number, Point>());
  const start = useRef<Point>({ x: 0, y: 0 });

  const grip = () => {
    const points = [...pointers.current.values()];
    const [a, b = a] = points;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  const release = (event: PointerEvent) => {
    if (!pointers.current.delete(event.pointerId) || pointers.current.size) return;
    if (!touching.current) return;
    touching.current = false;
    setAdjustment({ view, zoom, free: shown() });
  };

  const handlers = {
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      if (event.button !== 0 || pointers.current.size === 2) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const point = { x: event.clientX, y: event.clientY };
      if (!pointers.current.size) start.current = point;
      pointers.current.set(event.pointerId, point);
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (!pointers.current.has(event.pointerId)) return;
      const point = { x: event.clientX, y: event.clientY };
      if (!touching.current) {
        const moved = Math.hypot(point.x - start.current.x, point.y - start.current.y);
        if (pointers.current.size === 1 && moved < DRAG_PX) return;
        touching.current = true;
        gsap.killTweensOf(svg.current);
        // From here on the view no longer follows the needle.
        setAdjustment({ view, zoom, free: shown() });
      }
      const before = grip();
      pointers.current.set(event.pointerId, point);
      const after = grip();
      const now = shown();
      const screen = event.currentTarget.getBoundingClientRect();
      const units = unitsPerPixel(now, screen);
      const middle = middleOf(now);
      const held = {
        x: middle.x + (before.x - screen.left - screen.width / 2) * units,
        y: middle.y + (before.y - screen.top - screen.height / 2) * units,
      };
      const zoomed = before.spread && after.spread ? zoomAt(now, after.spread / before.spread, held, limits) : now;
      const scale = unitsPerPixel(zoomed, screen);
      const next = { ...zoomed, x: zoomed.x - (after.x - before.x) * scale, y: zoomed.y - (after.y - before.y) * scale };
      const { x, y, width, height } = keepOnCard(next, card, margin);
      svg.current?.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
    },
    onPointerUp: release,
    onPointerCancel: release,
  };

  return {
    initialViewBox: initial.current,
    handlers: enabled ? handlers : {},
    zoomIn: () => zoomBy(BUTTON_ZOOM),
    zoomOut: () => zoomBy(1 / BUTTON_ZOOM),
    canZoomIn: box.width > limits.min * 1.01,
    canZoomOut: box.width < limits.max * 0.99,
    isFree: free !== null,
    reset: () => setAdjustment({ view, zoom: 1, free: null }),
  };
}
