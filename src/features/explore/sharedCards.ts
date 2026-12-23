import { randomUUID } from 'node:crypto';
import path from 'node:path';
import * as blob from '@vercel/blob';
import sharp from 'sharp';
import { blobFiles, diskFiles, type Folder } from './cardFiles.ts';
import { NAME_LIMIT, NOTE_LIMIT, type SharedCard } from './items.ts';
import { takeShare } from './shareLimit.ts';

/*
 * Cards people sent in. New ones are "waiting" and nobody sees them.
 * The owner looks at them on the /review page, which moves them to "shown", the Explore page.
 *
 * With a Vercel Blob store connected they are kept there, which Vercel needs, as it does not let
 * the app write files. Without one they are kept on disk, one folder each, in data/cards.
 */
export const usesBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

const files = usesBlob
  ? blobFiles(blob)
  : diskFiles(path.join(/* turbopackIgnore: true */ process.env.CARDS_DIR ?? path.join(process.cwd(), 'data', 'cards')));

/** Stops someone from filling the storage. */
const MOST_WAITING = 200;
const MOST_SHOWN = 300;
const MAX_SIDE = 1400;

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

type Stored = Omit<SharedCard, 'id'> & { sent: string };

const idsIn = async (folder: Folder) => (await files.ids(folder)).filter((id) => ID.test(id));

/** Null when the details are missing or broken. */
function parseDetails(details: Uint8Array | null): Stored | null {
  if (!details) return null;
  try {
    const { name, note, ratio, sent } = JSON.parse(new TextDecoder().decode(details)) as Stored;
    const whole = typeof name === 'string' && typeof note === 'string' && typeof ratio === 'number' && typeof sent === 'string';
    return whole ? { name, note, ratio, sent } : null;
  } catch {
    return null;
  }
}

/**
 * Newest first. A card that is missing or broken is left out.
 * When the storage fails this throws, so that a list with cards left out by accident is never cached.
 */
export async function listCards(folder: Folder): Promise<SharedCard[]> {
  const cards = await Promise.all(
    (await idsIn(folder)).map(async (id) => {
      const details = parseDetails(await files.read(folder, id, 'card.json'));
      return details && { id, ...details };
    }),
  );
  return cards
    .filter((card) => card !== null)
    .sort((a, b) => b.sent.localeCompare(a.sent))
    .map(({ sent: _, ...card }) => card);
}

export const listSharedCards = async () => (await listCards('shown')).slice(0, MOST_SHOWN);

export async function readPicture(folder: Folder, id: string) {
  if (!ID.test(id)) return null;
  return files.read(folder, id, 'picture.webp');
}

const tidy = (text: string, limit: number) => text.replace(/\s+/g, ' ').trim().slice(0, limit);

export type SaveResult = 'saved' | 'full' | 'dailyLimit' | 'notImage';

/** Stores a picture for review. It is drawn again, which drops hidden data such as where it was taken. */
export async function saveSharedCard(picture: Uint8Array, name: string, note: string): Promise<SaveResult> {
  const drawn = await sharp(picture, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => null);
  if (!drawn) return 'notImage';

  // Before the storage is touched, and after the picture is checked, so a wrong file is not counted.
  if (!(await takeShare())) return 'dailyLimit';
  if ((await idsIn('waiting')).length >= MOST_WAITING) return 'full';

  const id = randomUUID();
  const card: Stored = {
    name: tidy(name, NAME_LIMIT),
    note: tidy(note, NOTE_LIMIT),
    ratio: drawn.info.width / drawn.info.height,
    sent: new Date().toISOString(),
  };
  await files.write('waiting', id, 'picture.webp', drawn.data);
  await files.write('waiting', id, 'card.json', new TextEncoder().encode(JSON.stringify(card, null, 2)));
  return 'saved';
}

/** Puts a card on the Explore page, or takes it off again. */
export async function moveCard(id: string, to: Folder) {
  const from: Folder = to === 'shown' ? 'waiting' : 'shown';
  // Pressing a button twice, or on an old page, does nothing.
  if (!ID.test(id) || !(await files.read(from, id, 'card.json'))) return;
  await files.move(id, from, to);
}

/** Deletes a card that was never shown. */
export async function deleteWaitingCard(id: string) {
  if (ID.test(id)) await files.remove('waiting', id);
}
