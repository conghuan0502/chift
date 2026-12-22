import { frameOf, photoHeight } from '@/features/design/cards';
import type { Photo } from '@/features/design/types';
import { drawNote, type PagePicture, pagePdf, outline, testLine } from './holeSheetPdf';
import { NOTE } from './holeSheet';

const A4 = { long: 297, short: 210 };
/** Most printers leave this much of the edge blank. */
const MARGIN = 5;
const PIXELS_PER_MM = 11.8;

/** The page a photo is printed on, or null when it is too large for A4. */
export function pageFor(photo: Photo) {
  const { width } = photo;
  const height = photoHeight(photo);
  const fits = (page: { width: number; height: number }) => width <= page.width - MARGIN * 2 && height <= page.height - MARGIN * 2;
  const tall = { width: A4.short, height: A4.long };
  const wide = { width: A4.long, height: A4.short };
  return fits(tall) ? tall : fits(wide) ? wide : null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The photo could not be read.'));
    image.src = src;
  });
}

/** The kept part of a photo in its print colours. */
async function drawPhoto(photo: Photo): Promise<PagePicture> {
  const image = await loadImage(photo.src);
  const [width, height] = [photo.width, photoHeight(photo)];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * PIXELS_PER_MM);
  canvas.height = Math.round(height * PIXELS_PER_MM);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The photo could not be drawn.');
  const frame = frameOf(photo);
  const [w, h] = [image.naturalWidth, image.naturalHeight];
  context.drawImage(image, frame.x * w, frame.y * h, frame.width * w, frame.height * h, 0, 0, canvas.width, canvas.height);

  if (photo.mono) {
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) {
      // The same mix as the filter on screen.
      const grey = 0.213 * data[i] + 0.715 * data[i + 1] + 0.072 * data[i + 2];
      data.fill(grey, i, i + 3);
    }
    context.putImageData(pixels, 0, 0);
  }

  const [, base64] = canvas.toDataURL('image/jpeg', 0.92).split(',');
  return {
    data: Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)),
    pixels: { width: canvas.width, height: canvas.height },
    width,
    height,
  };
}

/** One A4 page with the photo at real size and the line to cut along. */
export async function photoPagePdf(photo: Photo, note: string[]) {
  const page = pageFor(photo);
  if (!page) return null;
  const picture = await drawPhoto(photo);
  const x = (page.width - picture.width) / 2;
  const roomForNote = page.height - picture.height >= MARGIN * 2 + 16;
  const y = roomForNote ? MARGIN + 3 : (page.height - picture.height) / 2;
  const noteAt = { x: 14, y: y + picture.height + 9 };
  const text = roomForNote ? drawNote(note) : null;
  return pagePdf(
    page,
    [
      { picture, x, y },
      ...(text ? [{ picture: text, x: noteAt.x + NOTE.textX, y: noteAt.y - NOTE.lineHeight / 2 }] : []),
    ],
    ['0.47 G 0.2 w', outline({ x, y, width: picture.width, height: picture.height }), ...(roomForNote ? testLine(noteAt) : [])],
  );
}
