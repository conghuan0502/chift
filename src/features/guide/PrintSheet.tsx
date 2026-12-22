'use client';

import { HOLE_MM, type HoleSheet, NOTE, TEST_LINE } from './holeSheet';
import styles from './PrintSheet.module.css';

/** An A4 page with the holes at real size. Only visible when printing. */
export function PrintSheet({ sheet, note }: { sheet: HoleSheet; note: string[] }) {
  const { page, card, photo, holes } = sheet;
  return (
    <div className={styles.sheet} data-print-sheet aria-hidden>
      <style>{`@page { size: A4 ${page.width > page.height ? 'landscape' : 'portrait'}; margin: 0; }`}</style>
      <svg width={`${page.width}mm`} height={`${page.height}mm`} viewBox={`0 0 ${page.width} ${page.height}`}>
        <g transform={`translate(${sheet.note.x} ${sheet.note.y})`} fontSize={NOTE.fontSize} fontFamily="sans-serif">
          <path d={`M0 -1.5v3M0 0h${TEST_LINE}M${TEST_LINE} -1.5v3`} stroke="#000" strokeWidth="0.25" />
          {note.map((line, i) => (
            <text key={line} x={NOTE.textX} y={i * NOTE.lineHeight + 1.2}>
              {line}
            </text>
          ))}
        </g>
        <g fill="none" stroke="#777" strokeWidth="0.2">
          <rect {...card} />
          {photo && <rect {...photo} strokeDasharray="2 1.5" />}
        </g>
        <path d={holes.map(({ x, y }) => `M${x.toFixed(3)} ${y.toFixed(3)}h0`).join('')} stroke="#000" strokeWidth={HOLE_MM} strokeLinecap="round" />
      </svg>
    </div>
  );
}
