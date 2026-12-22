import type { Box, Point } from '@/features/studio/geometry';
import { type HoleSheet, HOLE_MM, NOTE, TEST_LINE } from './holeSheet';

const POINTS_PER_MM = 72 / 25.4;
const PIXELS_PER_MM = 24;

/** A JPEG for on a page. */
export interface PagePicture {
  data: Uint8Array;
  pixels: { width: number; height: number };
  /** Size on paper in millimetres. */
  width: number;
  height: number;
}

/** The note is a picture, because the fonts built into PDF have no Vietnamese letters. */
export function drawNote(lines: string[]): PagePicture | null {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return null;
  const font = `${NOTE.fontSize * PIXELS_PER_MM}px sans-serif`;
  context.font = font;
  canvas.width = Math.ceil(Math.max(...lines.map((line) => context.measureText(line).width))) + 4;
  canvas.height = Math.ceil(lines.length * NOTE.lineHeight * PIXELS_PER_MM);
  // Setting the size also resets the context.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#000';
  context.font = font;
  context.textBaseline = 'middle';
  lines.forEach((line, i) => context.fillText(line, 0, (i + 0.5) * NOTE.lineHeight * PIXELS_PER_MM));
  const [, base64] = canvas.toDataURL('image/jpeg', 0.92).split(',');
  return {
    data: Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)),
    pixels: { width: canvas.width, height: canvas.height },
    width: canvas.width / PIXELS_PER_MM,
    height: canvas.height / PIXELS_PER_MM,
  };
}

const n = (value: number) => String(Math.round(value * 1000) / 1000);

/** The outline of a box. */
export const outline = ({ x, y, width, height }: Box) => `${n(x)} ${n(y)} ${n(width)} ${n(height)} re S`;

/** The line that shows whether a page was printed at its real size. */
export function testLine(at: Point): string[] {
  const [left, right] = [at.x, at.x + TEST_LINE].map(n);
  return [
    '0 G 0.25 w',
    `${left} ${n(at.y - 1.5)} m ${left} ${n(at.y + 1.5)} l`,
    `${left} ${n(at.y)} m ${right} ${n(at.y)} l`,
    `${right} ${n(at.y - 1.5)} m ${right} ${n(at.y + 1.5)} l S`,
  ];
}

/** The lines and dots of a hole sheet, in PDF drawing commands. */
function drawSheet({ card, photo, holes, note }: HoleSheet): string[] {
  const out: string[] = [];
  out.push('0.47 G 0.2 w', outline(card));
  if (photo) out.push('[2 1.5] 0 d', outline(photo), '[] 0 d');
  out.push(...testLine(note));
  // Round ends turn a very short line into a dot. Some viewers leave out lines without any length.
  out.push(`1 J ${HOLE_MM} w`);
  for (const { x, y } of holes) out.push(`${n(x - 0.005)} ${n(y)} m ${n(x + 0.005)} ${n(y)} l S`);
  return out;
}

const n6 = (value: number) => value.toFixed(6);

/** The hole sheet as a PDF file of one page at real size. */
export const holeSheetPdf = (sheet: HoleSheet, note: PagePicture | null) =>
  pagePdf(sheet.page, note ? [{ picture: note, x: sheet.note.x + NOTE.textX, y: sheet.note.y - NOTE.lineHeight / 2 }] : [], drawSheet(sheet));

/** A PDF file of one page at real size. Pictures go under the drawing. All positions are millimetres from the top left. */
export function pagePdf(page: { width: number; height: number }, pictures: ({ picture: PagePicture } & Point)[], drawing: string[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  let length = 0;
  const write = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const offsets: number[] = [];
  const object = (dictionary: string, stream?: Uint8Array) => {
    offsets.push(length);
    write(`${offsets.length} 0 obj\n${dictionary}\n`);
    if (stream) {
      write('stream\n');
      write(stream);
      write('\nendstream\n');
    }
    write('endobj\n');
  };

  const k = n6(POINTS_PER_MM);
  const placed = pictures.map(({ picture, x, y }, i) => `q ${n(picture.width)} 0 0 ${n(-picture.height)} ${n(x)} ${n(y + picture.height)} cm /P${i} Do Q`);
  // PDF counts points from the bottom. After the first line it is millimetres from the top.
  const content = encoder.encode([`${k} 0 0 -${k} 0 ${n6(page.height * POINTS_PER_MM)} cm`, ...placed, ...drawing].join('\n'));
  const size = `${n6(page.width * POINTS_PER_MM)} ${n6(page.height * POINTS_PER_MM)}`;
  write('%PDF-1.6\n');
  // Asks the print window to start at 100% instead of fitting the page.
  object('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>');
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size}] /Contents 4 0 R /Resources << /XObject << ${pictures.map((_, i) => `/P${i} ${5 + i} 0 R`).join(' ')} >> >> >>`);
  object(`<< /Length ${content.length} >>`, content);
  for (const { picture } of pictures) {
    const { width, height } = picture.pixels;
    object(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.data.length} >>`,
      picture.data,
    );
  }
  const start = length;
  write(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  for (const offset of offsets) write(`${String(offset).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);

  const file = new Uint8Array(length);
  let position = 0;
  for (const part of parts) {
    file.set(part, position);
    position += part.length;
  }
  return file;
}
