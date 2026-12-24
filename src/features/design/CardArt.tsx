'use client';

import { memo, useId } from 'react';
import { StitchArt, type StitchArtProps } from '@/features/stitch/StitchArt';
import type { Grid } from '@/features/stitch/types';
import { threadOf } from '@/features/stitch/threads';
import { useChart } from '@/features/stitch/useChart';
import { lineColor, linesOf } from './lines';
import { SizedImage, type Sizing } from './SizedImage';
import { cardColor, cardSize, frameOf, photoHeight, TEXTURE_MM } from './cards';
import type { CardSettings, Design, Pattern, Photo } from './types';

/* The pieces of a card. Every view of a design is built from these. */

interface PictureProps {
  /** Fetches a copy that fits. Left out where the drawing is saved or zoomed, which needs the original. */
  sizing?: Sizing;
}

export function CardBase({ card, sizing }: { card: CardSettings } & PictureProps) {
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
        {texture &&
          (sizing ? (
            <SizedImage href={texture} width={TEXTURE_MM} height={TEXTURE_MM} sizing={sizing} />
          ) : (
            <image href={texture} width={TEXTURE_MM} height={TEXTURE_MM} />
          ))}
        <g stroke={lineColor(card)}>
          {lines.map(({ x1, y1, x2, y2, width: thickness }, i) => (
            <line key={i} data-grid-line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={thickness} />
          ))}
        </g>
      </g>
    </>
  );
}

export function PhotoArt({ photo, sizing }: { photo: Photo } & PictureProps) {
  const filter = useId();
  const frame = frameOf(photo);
  const height = photoHeight(photo);
  // The size of the whole photo, at the scale where the kept part fills its place on the card.
  const whole = { width: photo.width / frame.width, height: height / frame.height };
  const look = { href: photo.src, filter: photo.mono ? `url(#${filter})` : undefined };
  const grey = (
    <filter id={filter} colorInterpolationFilters="sRGB">
      <feColorMatrix type="saturate" values="0" />
    </filter>
  );
  // The middle of a photo needs no window around it. Drawing through one makes the page stutter the first time.
  if (!photo.frame) {
    const middle = { ...look, x: photo.x, y: photo.y, width: photo.width, height, preserveAspectRatio: 'xMidYMid slice' };
    return (
      <>
        {grey}
        {sizing ? <SizedImage {...middle} wholeWidth={whole.width} sizing={sizing} /> : <image {...middle} />}
      </>
    );
  }
  const picture = { ...look, ...whole, preserveAspectRatio: 'none' };
  return (
    <>
      {grey}
      <svg
        x={photo.x}
        y={photo.y}
        width={photo.width}
        height={height}
        viewBox={`${frame.x * whole.width} ${frame.y * whole.height} ${photo.width} ${height}`}
        preserveAspectRatio="none"
        overflow="hidden"
      >
        {sizing ? <SizedImage {...picture} sizing={sizing} /> : <image {...picture} />}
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
  sizing?: Sizing;
}

const WHEN_NEAR: Sizing = {};

/** A finished card, not editable. */
export const CardArt = memo(function CardArt({ design, label, className, reveal, sizing = WHEN_NEAR }: CardArtProps) {
  const { width, height } = cardSize(design.card);
  return (
    <svg className={className} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <CardBase card={design.card} sizing={sizing} />
      {design.photo && <PhotoArt photo={design.photo} sizing={sizing} />}
      {design.patterns.map((pattern) => (
        <PatternArt key={pattern.id} pattern={pattern} reveal={reveal} />
      ))}
    </svg>
  );
});
