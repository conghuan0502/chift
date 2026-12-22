'use client';

import { useTranslations } from 'next-intl';
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { CardBase, PhotoArt, placeOf } from '@/features/design/CardArt';
import { CELL_LIMITS, cardSize, photoHeight } from '@/features/design/cards';
import type { LineId } from '@/features/design/lines';
import { patternName } from '@/features/design/names';
import { useDesign, useDesignValue } from '@/features/design/store';
import type { Pattern } from '@/features/design/types';
import { StitchArt } from '@/features/stitch/StitchArt';
import { threadOf } from '@/features/stitch/threads';
import { useChart } from '@/features/stitch/useChart';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { PHOTO_MAX_PART, PHOTO_MIN_MM } from './actions';
import styles from './Canvas.module.css';
import type { Point } from './geometry';
import { Movable, type SnapState } from './Movable';

const MARGIN_MM = 9;

interface SharedProps {
  card: { width: number; height: number };
  unit: number;
  toCard: (event: PointerEvent) => Point;
  onSnap: (snap: SnapState | null) => void;
}

/** Where a photo goes on a card without one. */
function PhotoSpace({ card, onPick }: Pick<SharedProps, 'card'> & { onPick: () => void }) {
  const t = useTranslations('studio');
  const width = card.width * 0.64;
  const height = card.height * 0.64;
  return (
    <g
      data-ui
      className={styles.space}
      role="button"
      tabIndex={0}
      aria-label={t('addPhoto')}
      onClick={onPick}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onPick();
      }}
    >
      <rect x={(card.width - width) / 2} y={(card.height - height) / 2} width={width} height={height} rx="1" />
      <text x={card.width / 2} y={card.height / 2} textAnchor="middle" dominantBaseline="middle" fontSize={card.width * 0.045}>
        {t('addPhoto')}
      </text>
    </g>
  );
}

function PhotoItem({ onCrop, ...shared }: SharedProps & { onCrop: () => void }) {
  const t = useTranslations('studio');
  const photo = useDesign((s) => s.photo);
  const selected = useDesign((s) => s.selection === 'photo');
  const { select, checkpoint, patchPhoto, setPhoto } = useDesign.getState();
  const art = useRef<SVGGElement>(null);
  const src = photo?.src;
  const shown = useRef(src);

  // A new photo is laid down on the card. The one that was there when the page opened stays still.
  useGSAP(
    () => {
      if (shown.current === src) return;
      shown.current = src;
      if (!art.current || !canAnimate()) return;
      gsap.from(art.current, { scale: 1.08, rotation: -2.5, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.55, clearProps: 'all' });
    },
    { dependencies: [src] },
  );

  if (!photo) return null;
  return (
    <Movable
      {...shared}
      label={t('tabs.photo')}
      box={{ x: photo.x, y: photo.y, width: photo.width, height: photoHeight(photo) }}
      widthLimits={{ min: PHOTO_MIN_MM, max: shared.card.width * PHOTO_MAX_PART }}
      selected={selected}
      onSelect={() => select('photo')}
      onStart={checkpoint}
      onChange={({ x, y, width }) => patchPhoto({ x, y, width })}
      onRemove={() => setPhoto(null)}
      onOpen={onCrop}
    >
      <g ref={art}>
        <PhotoArt photo={photo} />
      </g>
    </Movable>
  );
}

/** Draws the lines on the card when another pattern is chosen. */
function useLineMotion(svg: RefObject<SVGSVGElement | null>, lines: LineId | undefined) {
  const shown = useRef(lines);
  useGSAP(
    () => {
      if (shown.current === lines) return;
      shown.current = lines;
      if (!lines || !canAnimate()) return;
      gsap.from('[data-grid-line]', { drawSVG: 0, duration: 0.7, ease: 'power2.inOut', stagger: { amount: 0.4 }, clearProps: 'strokeDasharray,strokeDashoffset' });
    },
    { dependencies: [lines], scope: svg, revertOnUpdate: true },
  );
}

function PatternItem({ pattern, isNew, ...shared }: SharedProps & { pattern: Pattern; isNew: boolean }) {
  const t = useTranslations();
  const chart = useChart(pattern.spec);
  const selected = useDesign((s) => s.selection === pattern.id);
  const { select, checkpoint, patchPattern, removePattern } = useDesign.getState();
  if (!chart) return null;
  const { cols, rows } = chart.grid;
  const { x, y, cell } = pattern;
  return (
    <Movable
      {...shared}
      label={patternName(pattern, t)}
      box={{ x, y, width: cols * cell, height: rows * cell }}
      angle={pattern.angle}
      onTurn={(angle) => patchPattern(pattern.id, { angle })}
      widthLimits={{ min: cols * CELL_LIMITS.min, max: cols * CELL_LIMITS.max }}
      selected={selected}
      onSelect={() => select(pattern.id)}
      onStart={checkpoint}
      onChange={(box) => patchPattern(pattern.id, { x: box.x, y: box.y, cell: box.width / cols })}
      onRemove={() => removePattern(pattern.id)}
    >
      <g transform={placeOf({ ...pattern, angle: 0 }, chart.grid)}>
        <StitchArt chart={chart} color={threadOf(pattern.thread).hex} reveal={isNew ? 'load' : undefined} />
      </g>
    </Movable>
  );
}

interface CanvasProps {
  svgRef: RefObject<SVGSVGElement | null>;
  /** A file is held over the page. */
  dropping: boolean;
  /** Shows where a photo goes while the card has none. */
  offerPhoto: boolean;
  onPick: () => void;
  onCrop: () => void;
}

export function Canvas({ svgRef, dropping, offerPhoto, onPick, onCrop }: CanvasProps) {
  const t = useTranslations('studio');
  const { card: settings, photo, patterns } = useDesignValue();
  useLineMotion(svgRef, settings.lines);
  const card = cardSize(settings);
  const [unit, setUnit] = useState(0.4);
  const [snap, setSnap] = useState<SnapState | null>(null);
  const [initialIds] = useState(() => new Set(patterns.map((p) => p.id)));

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const matrix = svg.getScreenCTM();
      if (matrix?.a) setUnit(1 / matrix.a);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    measure();
    return () => observer.disconnect();
  }, [svgRef, card.width, card.height]);

  const toCard = useCallback(
    (event: PointerEvent) => {
      const matrix = svgRef.current?.getScreenCTM();
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix?.inverse());
      return { x: point.x, y: point.y };
    },
    [svgRef],
  );

  const shared = { card, unit, toCard, onSnap: setSnap };
  return (
    <div
      className={`${styles.area} squared`}
      data-dropping={dropping || undefined}
      onPointerDown={() => useDesign.getState().select(null)}
    >
      <svg
        ref={svgRef}
        className={styles.svg}
        viewBox={`${-MARGIN_MM} ${-MARGIN_MM} ${card.width + MARGIN_MM * 2} ${card.height + MARGIN_MM * 2}`}
        aria-label={t('canvasLabel')}
        role="group"
      >
        <rect data-ui className={styles.shadow} width={card.width} height={card.height} rx="0.8" />
        <g className={styles.base}>
          <CardBase card={settings} />
        </g>
        {!photo && offerPhoto && <PhotoSpace card={card} onPick={onPick} />}
        <PhotoItem {...shared} onCrop={onCrop} />
        {patterns.map((pattern) => (
          <PatternItem key={pattern.id} pattern={pattern} isNew={!initialIds.has(pattern.id)} {...shared} />
        ))}
        {snap?.snapX && <line data-ui className={styles.guide} x1={card.width / 2} x2={card.width / 2} y1={0} y2={card.height} />}
        {snap?.snapY && <line data-ui className={styles.guide} y1={card.height / 2} y2={card.height / 2} x1={0} x2={card.width} />}
      </svg>
      {dropping && <p className={styles.drop}>{t('drop')}</p>}
    </div>
  );
}
