'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, useRef } from 'react';
import { Button } from '@/components/Button';
import { CentreIcon, CopyIcon, CropIcon, PutBackIcon, RemoveIcon } from '@/components/icons';
import { cardSize } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import { useDesign } from '@/features/design/store';
import type { Pattern } from '@/features/design/types';
import { useChart } from '@/features/stitch/useChart';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { centrePattern, centrePhoto, duplicatePattern } from './actions';
import { useFeedback } from './feedback';
import { boundsOf, isInside } from './geometry';
import styles from './Canvas.module.css';

/** Pixels around the card on the screen. */
export interface Room {
  side: number;
  below: number;
  /** Half the width of the card. */
  half: number;
}

/** Room for a column of buttons with only icons, and with words too. */
const COLUMN_PX = 60;
const WORDS_PX = 170;

interface BarProps {
  label: string;
  room: Room;
  /** True when the selected thing is in the lower half of the card. */
  isLow: boolean;
  children: ReactNode;
}

/** Beside the card when there is room, otherwise along the edge the selected thing is not on. */
function Bar({ label, room, isLow, children }: BarProps) {
  const t = useTranslations('studio.bar');
  const bar = useRef<HTMLDivElement>(null);
  const place = room.side >= COLUMN_PX ? 'side' : isLow && room.below < COLUMN_PX ? 'top' : 'bottom';
  const hasWords = place === 'side' ? room.side >= WORDS_PX : room.half * 2 >= 520;
  useGSAP(
    () => {
      if (!canAnimate()) return;
      const from = place === 'side' ? { x: -10 } : { y: place === 'top' ? -10 : 10 };
      gsap.from(bar.current!.children, { ...from, autoAlpha: 0, duration: 0.3, stagger: 0.035, clearProps: 'all' });
    },
    { dependencies: [place], scope: bar, revertOnUpdate: true },
  );
  return (
    <div
      ref={bar}
      role="group"
      aria-label={t('label', { name: label })}
      className={styles.bar}
      data-place={place}
      data-words={hasWords || undefined}
      style={{ '--half': `${room.half}px` } as CSSProperties}
      // A press next to the card lets go of what is selected.
      onPointerDown={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  );
}

function BarButton({ icon, label, onClick, isWarning }: { icon: ReactNode; label: string; onClick: () => void; isWarning?: boolean }) {
  return (
    <Button title={label} onClick={onClick} data-warning={isWarning || undefined}>
      {icon}
      <span>{label}</span>
    </Button>
  );
}

function PatternBar({ pattern, room }: { pattern: Pattern; room: Room }) {
  const t = useTranslations();
  const chart = useChart(pattern.spec);
  const card = cardSize(useDesign((s) => s.card));
  const { removePattern, putBack } = useFeedback();
  if (!chart) return null;
  const { cols, rows } = chart.grid;
  const box = { x: pattern.x, y: pattern.y, width: cols * pattern.cell, height: rows * pattern.cell };
  return (
    <Bar label={patternName(pattern, t)} room={room} isLow={box.y + box.height / 2 > card.height / 2}>
      {!isInside(boundsOf(box, pattern.angle ?? 0), card) && (
        <BarButton
          isWarning
          icon={<PutBackIcon />}
          label={t('studio.bar.putBack')}
          onClick={() => void putBack(pattern)}
        />
      )}
      <BarButton icon={<CentreIcon />} label={t('studio.bar.centre')} onClick={() => centrePattern(pattern, chart.grid)} />
      <BarButton icon={<CopyIcon />} label={t('studio.bar.copy')} onClick={() => duplicatePattern(pattern.id)} />
      <BarButton icon={<RemoveIcon />} label={t('studio.bar.remove')} onClick={() => removePattern(pattern)} />
    </Bar>
  );
}

function PhotoBar({ room, onCrop }: { room: Room; onCrop: () => void }) {
  const t = useTranslations('studio');
  const { removePhoto } = useFeedback();
  return (
    <Bar label={t('tabs.photo')} room={room} isLow={false}>
      <BarButton icon={<CropIcon />} label={t('bar.crop')} onClick={onCrop} />
      <BarButton icon={<CentreIcon />} label={t('bar.centre')} onClick={centrePhoto} />
      <BarButton icon={<RemoveIcon />} label={t('bar.remove')} onClick={removePhoto} />
    </Bar>
  );
}

/** The closest tools for what is selected, next to the card. The panel has all of them. */
export function SelectionBar({ room, onCrop }: { room: Room; onCrop: () => void }) {
  const isPhoto = useDesign((s) => s.selection === 'photo' && s.photo !== null);
  const pattern = useDesign((s) => s.patterns.find((p) => p.id === s.selection));
  if (isPhoto) return <PhotoBar room={room} onCrop={onCrop} />;
  return pattern ? <PatternBar key={pattern.id} pattern={pattern} room={room} /> : null;
}
