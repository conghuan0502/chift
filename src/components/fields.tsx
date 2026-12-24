'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, useId } from 'react';
import { CheckIcon } from './icons';
import styles from './fields.module.css';

interface Option<T extends string> {
  value: T;
  label: string;
  /** Shown instead of the label. The label stays available to screen readers. */
  preview?: ReactNode;
}

interface ChoiceProps<T extends string> {
  legend: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Icons and swatches show only the preview, and the label as a tooltip. */
  look?: 'segments' | 'icons' | 'grid' | 'swatches' | 'cards' | 'shapes';
  note?: string;
  /** Was chosen, but takes a moment to arrive. */
  pending?: T | null;
}

/** A group of radio buttons drawn as segments in one row or in rows of three, colour swatches or preview cards. */
export function Choice<T extends string>({ legend, options, value, onChange, look = 'segments', note, pending }: ChoiceProps<T>) {
  const name = useId();
  const hidesLabels = look === 'swatches' || look === 'icons';
  return (
    <fieldset>
      <legend className={styles.label}>
        {legend}
        {note && <span className={styles.note}>{note}</span>}
      </legend>
      <div className={look === 'icons' ? styles.segments : styles[look]}>
        {options.map((option) => (
          <label
            key={option.value}
            className={option.value === pending ? `${styles.option} sewing` : styles.option}
            data-tip={hidesLabels ? option.label : undefined}
            aria-busy={option.value === pending || undefined}
          >
            <input
              type="radio"
              className="visually-hidden"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.preview}
            <span className={option.preview && hidesLabels ? 'visually-hidden' : undefined}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface TickProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

/** A line to tick off. All of it can be pressed. */
export function Tick({ checked, onChange, children }: TickProps) {
  return (
    <label className={styles.tick}>
      <input type="checkbox" className="visually-hidden" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className={styles.box} aria-hidden>
        <CheckIcon />
      </span>
      {children}
    </label>
  );
}

const LEFT_FROM = 10;

/** Counts down once there is little room left, so typing does not just stop. */
export function RoomLeft({ text, max }: { text: string; max: number }) {
  const t = useTranslations('common');
  const left = max - text.length;
  return (
    <p className={styles.room} aria-live="polite" data-full={left <= 0 || undefined}>
      {left <= LEFT_FROM && t('roomLeft', { count: Math.max(0, left) })}
    </p>
  );
}

export const Swatch = ({ color, texture }: { color: string; texture?: string }) => (
  <span className={styles.swatch} style={{ backgroundColor: color, backgroundImage: texture && `url(${texture})` }} />
);

interface RangeProps {
  label: string;
  /** The value with its unit, as people read it. */
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Called before a change can start. */
  onStart?: () => void;
  onChange: (value: number) => void;
  hint?: string;
  /** Marks where the values start that are fine to use. Lower ones are shown in red. */
  safeFrom?: number;
}

export function Range({ label, display, onStart, onChange, hint, safeFrom, ...input }: RangeProps) {
  const id = useId();
  const { min, max, value } = input;
  const partOf = (at: number) => Math.min(1, Math.max(0, (at - min) / (max - min || 1)));
  return (
    <div>
      <div className={styles.label}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className={styles.note}>
          {display}
        </output>
      </div>
      <input
        {...input}
        id={id}
        type="range"
        className={styles.range}
        style={{ '--at': partOf(value), '--safe': partOf(safeFrom ?? min) } as CSSProperties}
        data-limit={safeFrom !== undefined || undefined}
        data-unsafe={(safeFrom !== undefined && value < safeFrom) || undefined}
        aria-valuetext={display}
        onPointerDown={onStart}
        // A key that is held down is one change.
        onKeyDown={(event) => !event.repeat && onStart?.()}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
