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
import { useFeedback } from './feedback';
import { boundsOf, isInside, type Point } from './geometry';
import { Movable, type SnapState } from './Movable';
import { type Room, SelectionBar } from './SelectionBar';

const MARGIN_MM = 9;

interface SharedProps {
  card: { width: number; height: number };
  unit: number;
  toCard: (event: PointerEvent) => Point;
  onSnap: (snap: SnapState | null) => void;
}

/** What the tour talks about: "photo", or the ids of patterns. */
type Pointed = readonly string[];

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

function PhotoItem({ onCrop, ...shared }: SharedProps & { pointed: boolean; onCrop: () => void }) {
  const t = useTranslations('studio');
  const photo = useDesign((s) => s.photo);
  const selected = useDesign((s) => s.selection === 'photo');
  const { select, checkpoint, patchPhoto } = useDesign.getState();
  const { removePhoto } = useFeedback();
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
      id="photo"
      label={t('tabs.photo')}
      box={{ x: photo.x, y: photo.y, width: photo.width, height: photoHeight(photo) }}
      widthLimits={{ min: PHOTO_MIN_MM, max: shared.card.width * PHOTO_MAX_PART }}
      selected={selected}
      onSelect={() => select('photo')}
      onLeave={() => select(null)}
      onStart={checkpoint}
      onChange={({ x, y, width }) => patchPhoto({ x, y, width })}
      onRemove={removePhoto}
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

function PatternItem({ pattern, isNew, ...shared }: SharedProps & { pattern: Pattern; isNew: boolean; pointed: boolean }) {
  const t = useTranslations();
  const chart = useChart(pattern.spec);
  const selected = useDesign((s) => s.selection === pattern.id);
  const { select, checkpoint, patchPattern } = useDesign.getState();
  const { removePattern } = useFeedback();
  if (!chart) return null;
  const { cols, rows } = chart.grid;
  const { x, y, cell } = pattern;
  const box = { x, y, width: cols * cell, height: rows * cell };
  return (
    <Movable
      {...shared}
      id={pattern.id}
      label={patternName(pattern, t)}
      box={box}
      angle={pattern.angle}
      offCard={!isInside(boundsOf(box, pattern.angle ?? 0), shared.card)}
      onTurn={(angle) => patchPattern(pattern.id, { angle })}
      widthLimits={{ min: cols * CELL_LIMITS.min, max: cols * CELL_LIMITS.max }}
      selected={selected}
      onSelect={() => select(pattern.id)}
      onLeave={() => select(null)}
      onStart={checkpoint}
      onChange={(box) => patchPattern(pattern.id, { x: box.x, y: box.y, cell: box.width / cols })}
      onRemove={() => removePattern(pattern)}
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
  /** A chosen file is being read. */
  opening: boolean;
  /** Shows where a photo goes while the card has none. */
  offerPhoto: boolean;
  pointed?: Pointed;
  onPick: () => void;
  onCrop: () => void;
}

const NOTHING: Pointed = [];

export function Canvas({ svgRef, dropping, opening, offerPhoto, pointed = NOTHING, onPick, onCrop }: CanvasProps) {
  const t = useTranslations('studio');
  const { card: settings, photo, patterns } = useDesignValue();
  useLineMotion(svgRef, settings.lines);
  const card = cardSize(settings);
  const [unit, setUnit] = useState(0.4);
  const [room, setRoom] = useState<Room>({ side: 0, below: 0, half: 0 });
  const [snap, setSnap] = useState<SnapState | null>(null);
  const [initialIds] = useState(() => new Set(patterns.map((p) => p.id)));

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      // From the layout and not from the screen, because the drawing may still be gliding to its place.
      const { clientWidth, clientHeight } = svg.parentElement!;
      const scale = Math.min(clientWidth / (card.width + MARGIN_MM * 2), clientHeight / (card.height + MARGIN_MM * 2));
      if (!scale) return;
      setUnit(1 / scale);
      const [width, height] = [card.width * scale, card.height * scale];
      setRoom({ side: (clientWidth - width) / 2, below: (clientHeight - height) / 2, half: width / 2 });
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
        <rect data-ui data-card className={styles.shadow} width={card.width} height={card.height} rx="0.8" />
        <g className={styles.base}>
          <CardBase card={settings} />
        </g>
        {!photo && !opening && (offerPhoto || !patterns.length) && <PhotoSpace card={card} onPick={onPick} />}
        <PhotoItem {...shared} pointed={pointed.includes('photo')} onCrop={onCrop} />
        {patterns.map((pattern) => (
          <PatternItem key={pattern.id} pattern={pattern} isNew={!initialIds.has(pattern.id)} pointed={pointed.includes(pattern.id)} {...shared} />
        ))}
        {snap?.snapX && <line data-ui className={styles.guide} x1={card.width / 2} x2={card.width / 2} y1={0} y2={card.height} />}
        {snap?.snapY && <line data-ui className={styles.guide} y1={card.height / 2} y2={card.height / 2} x1={0} x2={card.width} />}
      </svg>
      <SelectionBar room={room} onCrop={onCrop} />
      {dropping && <p className={styles.drop}>{t('drop')}</p>}
      {opening && (
        <p role="status" className={`${styles.drop} ${styles.opening} sewing`}>
          {t('opening')}
        </p>
      )}
    </div>
  );
}
