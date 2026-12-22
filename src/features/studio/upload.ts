/** Leaves enough detail to print a part of the photo, and still fits in the storage of a browser. */
const MAX_SIDE = 2000;

export interface LoadedPhoto {
  src: string;
  ratio: number;
}

export type PhotoErrorCode = 'notImage' | 'cannotOpen' | 'cannotResize' | 'unknown';

/** Carries a code, so the page can explain it in the reader's language. */
export class PhotoError extends Error {
  readonly code: PhotoErrorCode;
  constructor(code: PhotoErrorCode) {
    super(code);
    this.code = code;
  }
}

/** Reads a photo in the browser and shrinks it so it can be stored there. Nothing is uploaded. */
export async function readPhoto(file: File): Promise<LoadedPhoto> {
  if (!file.type.startsWith('image/')) throw new PhotoError('notImage');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError('cannotOpen');
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new PhotoError('cannotResize');
  // JPG has no transparency, so clear areas become white like the card.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { src: canvas.toDataURL('image/jpeg', 0.86), ratio: canvas.width / canvas.height };
}
