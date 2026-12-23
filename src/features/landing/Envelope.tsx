import { useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, useId } from 'react';
import { PatternArt } from '@/features/design/CardArt';
import { sizedUrl } from '@/features/design/imageSizes';
import type { Pattern } from '@/features/design/types';
import { type MotifId, motifGrid } from '@/features/stitch/motifs';
import type { ThreadCode } from '@/features/stitch/threads';
import styles from './Envelope.module.css';

export interface EnvelopeStyle {
  /** Colour of the paper. */
  paper: string;
  /** Colour of the checks inside. */
  lining: string;
  /** Stitched on the front, and on the tip of the flap. */
  motif: MotifId;
  thread: ThreadCode;
  /** Carries the engraving and the letter instead of the motif. */
  printed?: boolean;
}

interface Size {
  width: number;
  height: number;
}

/** Millimetres around the card. */
export const envelopeSize = (card: Size): Size => ({ width: card.width + 10, height: card.height + 7 });

/** Shapes are drawn on a 190 mm wide envelope with a 101 mm flap, and stretched to the real one. */
function shapesOf({ width, height }: Size, flap: number) {
  const fit = (path: string) =>
    path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${((x * width) / 190).toFixed(2)} ${((y * flap) / 101).toFixed(2)}`);
  const bottom = height.toFixed(2);
  return {
    flap: fit('M0 0L190 0C184 10 176 17 168 24L104 94Q95 108 86 94L22 24C14 17 6 10 0 0Z'),
    // The two sides and the bottom, folded in. The dip is the opening.
    pocket: `${fit('M0 0C6 8 14 13 22 19L87 66Q95 72 103 66L168 19C176 13 184 8 190 0')}V${bottom}H0Z`,
    seams: `${fit('M66 72')}L0 ${bottom}${fit('M124 72')}L${width} ${bottom}`,
  };
}

function stitched(motif: MotifId, thread: ThreadCode, cell: number, x: number, y: number): Pattern {
  const { cols, rows } = motifGrid(motif);
  return { id: motif, spec: { kind: 'motif', motif }, thread, cell, x: x - (cols * cell) / 2, y: y - (rows * cell) / 2 };
}

/** An envelope is never much wider than 300 pixels. */
const ROUGH_PAPER = sizedUrl('/textures/rough-paper.webp', 640);
const TULIP_PRINT = sizedUrl('/textures/tulip-print.webp', 640);

const LINES = ['line1', 'line2', 'line3', 'line4', 'line5', 'line6', 'line7', 'line8'] as const;

/** Colours of the thread ends that jump out. */
const BITS = ['#cb2030', '#f7cb62', '#061cfb', '#f4a9b4', '#476b3b', '#f28019', '#a9c9e2', '#e2566f', '#cb2030', '#f7cb62'];

/** Flap and pocket each show their own part of the same sheet. */
function Paper({ shape, size, color, printed }: { shape: string; size: Size; color: string; printed?: boolean }) {
  const clip = useId();
  const t = useTranslations('envelope');
  const sheet = Math.max(size.width, size.height);
  return (
    <>
      <clipPath id={clip}>
        <path d={shape} />
      </clipPath>
      <g clipPath={`url(#${clip})`} className={styles.paper}>
        <image href={ROUGH_PAPER} width={sheet} height={sheet} />
        <rect width={size.width} height={size.height} fill={color} />
        {printed && (
          <>
            <image href={TULIP_PRINT} x="49" y="20" width="138" height="88.7" opacity="0.88" />
            <text className={styles.text} y="38">
              {LINES.map((line) => (
                <tspan key={line} x="6" dy="6.6">
                  {t(line)}
                </tspan>
              ))}
            </text>
          </>
        )}
      </g>
    </>
  );
}

interface EnvelopeProps {
  card: Size;
  look: EnvelopeStyle;
  children: ReactNode;
}

/** An envelope with a card inside. envelopeMotion opens it. */
export function Envelope({ card, look, children }: EnvelopeProps) {
  const lining = useId();
  const size = envelopeSize(card);
  const flap = look.printed ? size.height * 0.76 : Math.min(size.height * 0.5, 80);
  const shapes = shapesOf(size, flap);
  const viewBox = `0 0 ${size.width} ${size.height}`;
  const middle = size.width / 2;
  const style = {
    '--paper': look.paper,
    '--ratio': size.width / size.height,
    '--card-width': `${(card.width / size.width) * 100}%`,
  } as CSSProperties;

  return (
    <span data-envelope className={styles.envelope} style={style}>
      <span data-sleeve className={styles.inside} />
      <span data-letter-card className={styles.card}>
        {children}
      </span>
      <svg data-sleeve data-pocket className={styles.pocket} viewBox={viewBox}>
        {/* Shadows are drawn, not filtered, so nothing has to be blurred again while it moves. */}
        <path className={styles.shade} d={shapes.pocket} transform="translate(0 -1.3)" />
        <path className={styles.shade} d={shapes.pocket} transform="translate(0 -0.6)" />
        <Paper shape={shapes.pocket} size={size} color={look.paper} printed={look.printed} />
        <path className={styles.fold} d={shapes.seams} />
        {!look.printed && (
          <PatternArt pattern={stitched(look.motif, look.thread, 2.4, middle, flap + (size.height - flap) * 0.36)} />
        )}
      </svg>
      <span data-flap className={styles.flap}>
        <svg data-flap-inside className={styles.flapInside} viewBox={viewBox}>
          <pattern id={lining} width="7" height="7" patternUnits="userSpaceOnUse">
            <rect width="7" height="7" fill="#fbf6f0" />
            <path d="M0 1.75H7M1.75 0V7" stroke={look.lining} strokeOpacity="0.45" strokeWidth="3.5" />
          </pattern>
          <path d={shapes.flap} fill={look.paper} />
          <path d={shapes.flap} fill={`url(#${lining})`} transform={`translate(${size.width * 0.05} 0) scale(0.9)`} />
        </svg>
        <svg data-flap-outside viewBox={viewBox}>
          <path className={styles.shade} d={shapes.flap} transform="translate(0 2)" />
          <path className={styles.shade} d={shapes.flap} transform="translate(0 1)" />
          <Paper shape={shapes.flap} size={size} color={look.paper} printed={look.printed} />
          <path className={styles.edge} d={shapes.flap} />
          <PatternArt pattern={stitched(look.motif, look.thread, 2.1, middle, flap - 15)} />
        </svg>
      </span>
      {look.printed &&
        BITS.map((color, i) => (
          <svg key={i} data-bit className={styles.bit} viewBox="0 0 10 10" stroke={color}>
            <path d="M1.5 8.5L8.5 1.5M8.5 8.5L1.5 1.5" />
          </svg>
        ))}
    </span>
  );
}
