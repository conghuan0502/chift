'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef } from 'react';
import { type CropFrame, type Handle, moveFrame, resizeFrame, zoomFrame, zoomOf } from '@/features/design/crop';
import type { Photo } from '@/features/design/types';
import styles from './CropDialog.module.css';

const CORNERS: Handle[] = [
  { h: -1, v: -1 },
  { h: 1, v: -1 },
  { h: 1, v: 1 },
  { h: -1, v: 1 },
];

const EDGES: Handle[] = [
  { h: 0, v: -1 },
  { h: 1, v: 0 },
  { h: 0, v: 1 },
  { h: -1, v: 0 },
];

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function cursorOf({ h, v }: Handle) {
  if (!h) return 'ns-resize';
  if (!v) return 'ew-resize';
  return h === v ? 'nwse-resize' : 'nesw-resize';
}

const percent = (value: number) => `${value * 100}%`;

interface CropFrameEditorProps {
  photo: Photo;
  frame: CropFrame;
  /** Only the corners can be pulled, and the frame keeps its shape. */
  keepShape: boolean;
  /** `resized` is false when the frame only moved. */
  onChange: (frame: CropFrame, resized: boolean) => void;
}

/** The whole photo, with a frame over the part that is kept. */
export function CropFrameEditor({ photo, frame, keepShape, onChange }: CropFrameEditorProps) {
  const t = useTranslations('cropDialog');
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ from: { x: number; y: number }; frame: CropFrame; handle: Handle | null } | null>(null);

  const toPhoto = (event: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };

  const begin = (event: PointerEvent<HTMLElement>, handle: Handle | null) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { from: toPhoto(event), frame, handle };
  };

  const move = (event: PointerEvent) => {
    const active = gesture.current;
    if (!active) return;
    event.stopPropagation();
    const pointer = toPhoto(event);
    const dx = pointer.x - active.from.x;
    const dy = pointer.y - active.from.y;
    const { handle, frame: start } = active;
    if (!handle) {
      onChange(moveFrame(start, dx, dy), false);
      return;
    }
    // Measured from the edge itself, so it does not jump to a pointer that took hold beside it.
    const edge = {
      x: (handle.h > 0 ? start.x + start.width : start.x) + dx,
      y: (handle.v > 0 ? start.y + start.height : start.y) + dy,
    };
    onChange(resizeFrame(start, handle, edge, keepShape), true);
  };

  const end = () => {
    gesture.current = null;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const arrow = ARROWS[event.key];
    const grow = event.key === '+' || event.key === '=' ? 1.05 : event.key === '-' ? 1 / 1.05 : 0;
    if (arrow) {
      const step = event.shiftKey ? 0.05 : 0.01;
      onChange(moveFrame(frame, arrow[0] * step, arrow[1] * step), false);
    } else if (grow) {
      onChange(zoomFrame(frame, zoomOf(frame) * grow), true);
    } else {
      return;
    }
    event.preventDefault();
  };

  const place: CSSProperties = {
    left: percent(frame.x),
    top: percent(frame.y),
    width: percent(frame.width),
    height: percent(frame.height),
  };
  const drag = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };

  return (
    <div ref={stage} className={styles.photo} style={{ '--shape': photo.ratio } as CSSProperties}>
      <img src={photo.src} alt="" draggable={false} data-mono={photo.mono || undefined} />
      <div className={styles.shade}>
        <div style={place} />
      </div>
      <div
        className={styles.frame}
        style={place}
        role="button"
        tabIndex={0}
        aria-label={t('frame')}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => begin(event, null)}
        {...drag}
      >
        {(keepShape ? CORNERS : [...EDGES, ...CORNERS]).map((handle) => (
          <span
            key={`${handle.h}${handle.v}`}
            className={styles.handle}
            data-edge={!handle.h ? 'x' : !handle.v ? 'y' : undefined}
            style={{ left: percent((handle.h + 1) / 2), top: percent((handle.v + 1) / 2), cursor: cursorOf(handle) }}
            onPointerDown={(event) => begin(event, handle)}
            {...drag}
          />
        ))}
      </div>
    </div>
  );
}
