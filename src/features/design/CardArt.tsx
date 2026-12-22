'use client';

import { useId } from 'react';
import { StitchArt, type StitchArtProps } from '@/features/stitch/StitchArt';
import type { Grid } from '@/features/stitch/types';
import { threadOf } from '@/features/stitch/threads';
import { useChart } from '@/features/stitch/useChart';
import { lineColor, linesOf } from './lines';
import { cardColor, cardSize, frameOf, photoHeight, TEXTURE_MM } from './cards';
import type { CardSettings, Design, Pattern, Photo } from './types';

/* The pieces of a card. Every view of a design is built from these. */

export function CardBase({ card }: { card: CardSettings }) {
  const clip = useId();
  const { width, height } = cardSize(card);
  const { hex, texture } = cardColor(card.color);
  const lines = linesOf(card);
  const shape = <rect width={width} height={height} rx="0.8" fill={hex} />;
  if (!texture && !lines.length) return shape;
  return (
    <>
      <clipPath id={clip}>{shape}</clipPath>
      {shape}
      <g clipPath={`url(#${clip})`}>
        {texture && <image href={texture} width={TEXTURE_MM} height={TEXTURE_MM} />}
        <g stroke={lineColor(card)}>
          {lines.map(({ x1, y1, x2, y2, width: thickness }, i) => (
            <line key={i} data-grid-line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={thickness} />
          ))}
        </g>
      </g>
    </>
  );
}

export function PhotoArt({ photo }: { photo: Photo }) {
  const filter = useId();
  const frame = frameOf(photo);
  const height = photoHeight(photo);
  // The size of the whole photo, at the scale where the kept part fills its place on the card.
  const whole = { width: photo.width / frame.width, height: height / frame.height };
  return (
    <>
      <filter id={filter} colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <svg
        x={photo.x}
        y={photo.y}
        width={photo.width}
        height={height}
        viewBox={`${frame.x * whole.width} ${frame.y * whole.height} ${photo.width} ${height}`}
        preserveAspectRatio="none"
        overflow="hidden"
      >
        <image
          href={photo.src}
          width={whole.width}
          height={whole.height}
          preserveAspectRatio="none"
          filter={photo.mono ? `url(#${filter})` : undefined}
        />
      </svg>
    </>
  );
}

/** Puts a chart, drawn in stitches, where its pattern is on the card. */
export function placeOf({ x, y, cell, angle = 0 }: Pattern, { cols, rows }: Pick<Grid, 'cols' | 'rows'>) {
  const turn = angle ? ` rotate(${angle} ${(cols * cell) / 2} ${(rows * cell) / 2})` : '';
  return `translate(${x} ${y})${turn} scale(${cell})`;
}

type PatternArtProps = { pattern: Pattern } & Pick<StitchArtProps, 'reveal' | 'progress'>;

export function PatternArt({ pattern, ...art }: PatternArtProps) {
  const chart = useChart(pattern.spec);
  if (!chart) return null;
  return (
    <g transform={placeOf(pattern, chart.grid)}>
      <StitchArt chart={chart} color={threadOf(pattern.thread).hex} {...art} />
    </g>
  );
}

interface CardArtProps {
  design: Design;
  label: string;
  className?: string;
  reveal?: StitchArtProps['reveal'];
}

/** A finished card, not editable. */
export function CardArt({ design, label, className, reveal }: CardArtProps) {
  const { width, height } = cardSize(design.card);
  return (
    <svg className={className} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <CardBase card={design.card} />
      {design.photo && <PhotoArt photo={design.photo} />}
      {design.patterns.map((pattern) => (
        <PatternArt key={pattern.id} pattern={pattern} reveal={reveal} />
      ))}
    </svg>
  );
}
