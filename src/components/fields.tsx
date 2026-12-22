'use client';

import { type ReactNode, useId } from 'react';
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
  look?: 'segments' | 'grid' | 'swatches' | 'cards' | 'shapes';
  note?: string;
}

/** A group of radio buttons drawn as segments in one row or in rows of three, colour swatches or preview cards. */
export function Choice<T extends string>({ legend, options, value, onChange, look = 'segments', note }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className={styles.label}>
        {legend}
        {note && <span className={styles.note}>{note}</span>}
      </legend>
      <div className={styles[look]}>
        {options.map((option) => (
          <label key={option.value} className={styles.option} title={option.label}>
            <input
              type="radio"
              className="visually-hidden"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.preview}
            <span className={option.preview && look === 'swatches' ? 'visually-hidden' : undefined}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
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
  onStart?: () => void;
  onChange: (value: number) => void;
  hint?: string;
}

export function Range({ label, display, onStart, onChange, hint, ...input }: RangeProps) {
  const id = useId();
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
        aria-valuetext={display}
        onPointerDown={onStart}
        onKeyDown={onStart}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
