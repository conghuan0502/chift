import { lineColor, linesOf } from '@/features/design/lines';
import type { CardSettings } from '@/features/design/types';
import { channelsOf } from '@/lib/color';
import { NOTE, placeOnPage } from './holeSheet';
import { drawNote, pagePdf, testLine } from './holeSheetPdf';

const n = (value: number) => value.toFixed(3);

/** One A4 page with the lines of a card and the edge to cut along, to print on the card itself. */
export async function linePagePdf(card: CardSettings, note: string[]) {
  const { page, box, fillsPage } = placeOnPage(card);
  const drawing = [
    `q ${n(box.x)} ${n(box.y)} ${n(box.width)} ${n(box.height)} re W n`,
    `${channelsOf(lineColor(card)).map((c) => n(c / 255)).join(' ')} RG`,
    ...linesOf(card).map((l) => `${n(l.width)} w ${n(box.x + l.x1)} ${n(box.y + l.y1)} m ${n(box.x + l.x2)} ${n(box.y + l.y2)} l S`),
    'Q',
  ];
  // A card as large as the page has no edge to cut, and no room for the test line.
  if (fillsPage) return pagePdf(page, [], drawing);
  const at = { x: 14, y: box.y + box.height + 12 };
  const text = drawNote(note);
  return pagePdf(page, text ? [{ picture: text, x: at.x + NOTE.textX, y: at.y - NOTE.lineHeight / 2 }] : [], [
    ...drawing,
    `0.47 G 0.2 w ${n(box.x)} ${n(box.y)} ${n(box.width)} ${n(box.height)} re S`,
    ...testLine(at),
  ]);
}
