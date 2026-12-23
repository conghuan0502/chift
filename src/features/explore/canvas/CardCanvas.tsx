'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CardArt } from '@/features/design/CardArt';
import { cardSize } from '@/features/design/cards';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { type ExploreItem, isShared, pictureOf } from '../items';
import { useItemTitle } from '../useItemTitle';
import styles from './CardCanvas.module.css';
import { CELL, indexAt, shiftFor, ZOOM } from './lattice';
import { placeStyle, useCanvas } from './useCanvas';
import { ZoomControl } from './ZoomControl';

/** Spare cards around the window have their photo before they are dragged in. */
const SIZING = { eager: true, zoom: ZOOM.max };

interface PlaceProps {
  item: ExploreItem;
  column: number;
  row: number;
  /** The one place the Tab key stops at. */
  current: boolean;
  onOpen: (id: string, column: number, row: number) => void;
}

const Place = memo(function Place({ item, column, row, current, onOpen }: PlaceProps) {
  const t = useTranslations('explore');
  const title = useItemTitle()(item);
  const shared = isShared(item);
  const size = shared ? { width: item.ratio, height: 1 } : cardSize(item.design.card);
  const ratio = size.width / size.height;
  return (
    <button
      type="button"
      data-place={`${column}:${row}`}
      data-column={column}
      data-row={row}
      className={styles.place}
      style={placeStyle(column, row)}
      tabIndex={current ? 0 : -1}
      aria-haspopup="dialog"
      aria-label={t('open', { title })}
      onClick={() => onOpen(item.id, column, row)}
    >
      <span className={styles.box}>
        {/* The longest side is the same for every card. */}
        <span data-flip-id={item.id} className={styles.face} style={{ width: `${Math.min(1, ratio) * 100}%`, aspectRatio: ratio }}>
          {shared ? <img src={pictureOf(item)} alt="" draggable={false} /> : <CardArt design={item.design} label="" sizing={SIZING} />}
        </span>
      </span>
    </button>
  );
});

const STEPS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

interface CardCanvasProps {
  items: ExploreItem[];
  onOpen: (id: string) => void;
}

/** Cards on squared paper without an edge, to drag around. */
export function CardCanvas({ items, onOpen }: CardCanvasProps) {
  const t = useTranslations('explore');
  const hint = useId();
  const shift = useMemo(() => shiftFor(items.length), [items.length]);
  const { stage, world, range, zoom, ready, dragging, zoomTo, showing, bringIn, handlers } = useCanvas();
  const [current, setCurrent] = useState({ column: 0, row: 0 });

  // Tab should land on a card people can see, also after they dragged the last one away.
  useEffect(() => {
    const { left, right, top, bottom } = showing();
    const isShown = current.column >= left && current.column <= right && current.row >= top && current.row <= bottom;
    if (!isShown && !dragging) setCurrent({ column: Math.round((left + right) / 2), row: Math.round((top + bottom) / 2) });
  }, [range, dragging]);

  // The pile from the front page is dealt out over the whole canvas.
  useGSAP(
    () => {
      if (!ready || !canAnimate()) return;
      const places = gsap.utils.toArray<HTMLElement>('[data-place]');
      const distance = (place: HTMLElement) => Math.hypot(Number(place.dataset.column), Number(place.dataset.row));
      gsap.from(places, {
        x: (_, place: HTMLElement) => -Number(place.dataset.column) * CELL.width,
        y: (_, place: HTMLElement) => -Number(place.dataset.row) * CELL.height,
        rotation: gsap.utils.random(-14, 14, 1, true),
        duration: 1.2,
        delay: (_, place: HTMLElement) => 0.1 + distance(place) * 0.05,
        ease: 'expo.out',
        clearProps: 'transform',
      });
    },
    { scope: stage, dependencies: [ready] },
  );

  const onKeyDown = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step || !(event.target instanceof HTMLElement) || !event.target.dataset.place) return;
    event.preventDefault();
    const next = { column: current.column + step[0], row: current.row + step[1] };
    setCurrent(next);
    stage.current?.querySelector<HTMLElement>(`[data-place="${next.column}:${next.row}"]`)?.focus({ preventScroll: true });
    bringIn(next.column, next.row);
  };

  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  // Stays the same function, so moving the canvas does not draw every card again.
  const open = useMemo(
    () => (id: string, column: number, row: number) => {
      setCurrent({ column, row });
      openRef.current(id);
    },
    [],
  );

  return (
    <div className={styles.frame}>
      <p id={hint} className="visually-hidden">
        {t('keys')}
      </p>
      <div
        ref={stage}
        role="group"
        aria-label={t('canvas')}
        aria-describedby={hint}
        className={`${styles.stage} squared`}
        data-dragging={dragging || undefined}
        data-ready={ready || undefined}
        onKeyDown={onKeyDown}
        {...handlers}
      >
        <div ref={world} className={styles.world}>
          {span(range.top, range.bottom).flatMap((row) =>
            span(range.left, range.right).map((column) => (
              <Place
                key={`${column}:${row}`}
                item={items[indexAt(column, row, items.length, shift)]}
                column={column}
                row={row}
                current={column === current.column && row === current.row}
                onOpen={open}
              />
            )),
          )}
        </div>
      </div>
      <ZoomControl zoom={zoom} onZoom={zoomTo} />
    </div>
  );
}
