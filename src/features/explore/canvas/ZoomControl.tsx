'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, useRef } from 'react';
import { Button } from '@/components/Button';
import { Needle } from '@/features/guide/Needle';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { levelOf, ZOOM, zoomOf } from './lattice';
import styles from './ZoomControl.module.css';

const STEP = 1.25;
const STITCHES = 10;
const PITCH = 10;
const SIDE = 6;
const TOP = 25;

/** Corners of every stitch in the row, in the order they are sewn. */
const ROW = Array.from({ length: STITCHES }, (_, index) => {
  const [left, right, bottom] = [4 + index * PITCH, 4 + index * PITCH + SIDE, TOP + SIDE];
  return [
    { from: { x: left, y: bottom }, to: { x: right, y: TOP } },
    { from: { x: right, y: bottom }, to: { x: left, y: TOP } },
  ];
}).flat();

const LEGS = ROW.map(({ from, to }) => `M${from.x} ${from.y}L${to.x} ${to.y}`);

interface ZoomControlProps {
  zoom: number;
  onZoom: (zoom: number) => void;
}

/** A row of cross stitches: the closer people are, the more of it is sewn. The needle can be dragged along. */
export function ZoomControl({ zoom, onZoom }: ZoomControlProps) {
  const t = useTranslations('explore');
  const root = useRef<HTMLDivElement>(null);
  const sewing = useRef<gsap.core.Timeline>(null);
  const started = useRef(false);
  const level = levelOf(zoom);
  const percent = `${Math.round(zoom * 100)}%`;

  // The whole row as one timeline. Zooming moves through it, so it also unpicks.
  useGSAP(
    () => {
      const needle = '[data-needle]';
      const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none', duration: 1 } });
      gsap.set(needle, ROW[0].from);
      gsap.utils.toArray<SVGPathElement>('[data-leg]').forEach((leg, index) => {
        const { from, to } = ROW[index];
        if (index) timeline.to(needle, { ...from, duration: 0.5 });
        timeline.fromTo(leg, { drawSVG: '0%' }, { drawSVG: '100%' }).to(needle, { ...to }, '<');
      });
      gsap.set('[data-thread]', { visibility: 'visible' });
      sewing.current = timeline;
      started.current = false;
    },
    { scope: root },
  );

  // Buttons, wheel, pinch and slider all end up here.
  useGSAP(
    () => {
      const timeline = sewing.current;
      if (!timeline) return;
      if (!canAnimate()) {
        timeline.progress(level);
        return;
      }
      const opening = !started.current;
      gsap.to(timeline, {
        progress: level,
        duration: opening ? 1.5 : 0.35,
        delay: opening ? 0.9 : 0,
        ease: opening ? 'power1.inOut' : 'power2.out',
        overwrite: true,
        onStart: () => {
          started.current = true;
        },
      });
    },
    { scope: root, dependencies: [level] },
  );

  const { contextSafe } = useGSAP({ scope: root });
  const zoomOut = contextSafe(() => {
    onZoom(zoom / STEP);
    if (canAnimate()) gsap.fromTo('[data-minus]', { scaleX: 0.3 }, { scaleX: 1, transformOrigin: '50% 50%', duration: 0.7, ease: 'elastic.out(1, 0.45)' });
  });
  const zoomIn = contextSafe(() => {
    onZoom(zoom * STEP);
    // A quarter turn, after which a plus looks the same again.
    if (canAnimate()) gsap.fromTo('[data-plus]', { rotation: 0 }, { rotation: 90, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(2.4)' });
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const closer = event.key === 'ArrowRight' || event.key === 'ArrowUp';
    if (!closer && event.key !== 'ArrowLeft' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (closer) zoomIn();
    else zoomOut();
  };

  return (
    <div ref={root} role="group" aria-label={t('zoom')} className={styles.zoom}>
      <Button look="plain" className={styles.step} aria-label={t('zoomOut')} disabled={zoom <= ZOOM.min} onClick={zoomOut}>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path data-minus d="M3 8h10" />
        </svg>
      </Button>
      <div className={styles.track}>
        <svg viewBox={`0 0 ${STITCHES * PITCH + 18} 44`} aria-hidden>
          <path className={styles.holes} d={LEGS.join('')} />
          <g data-thread visibility="hidden">
            {LEGS.map((d) => (
              <path key={d} data-leg className={styles.leg} d={d} />
            ))}
            <g data-needle>
              <g className={styles.needle}>
                <g transform="rotate(38) scale(4.7)">
                  <Needle />
                </g>
              </g>
            </g>
          </g>
        </svg>
        <input
          type="range"
          aria-label={t('zoom')}
          aria-valuetext={percent}
          min={0}
          max={100}
          step={1}
          value={Math.round(level * 100)}
          onChange={(event) => onZoom(zoomOf(Number(event.target.value) / 100))}
          onKeyDown={onKeyDown}
        />
      </div>
      <Button look="plain" className={styles.step} aria-label={t('zoomIn')} disabled={zoom >= ZOOM.max} onClick={zoomIn}>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path data-plus d="M3 8h10M8 3v10" />
        </svg>
      </Button>
      <span className={styles.percent} aria-hidden>
        {percent}
      </span>
    </div>
  );
}
