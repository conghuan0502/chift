import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { NAME_LIMIT, NOTE_LIMIT, type SharedCard } from './items';

/*
 * Cards people sent in, one folder each. New ones land in "waiting" and nobody sees them.
 * To put a card on the Explore page, move its folder to "shown". To take it off, move it out again.
 *
 * This needs a server that keeps its disk. On a host that does not, swap the three
 * functions below for a database and file storage.
 */
const ROOT = path.join(/* turbopackIgnore: true */ process.env.CARDS_DIR ?? path.join(process.cwd(), 'data', 'cards'));
const WAITING = path.join(ROOT, 'waiting');
const SHOWN = path.join(ROOT, 'shown');

/** Stops someone from filling the disk. */
const MOST_WAITING = 200;
const MOST_SHOWN = 300;
const MAX_SIDE = 1400;

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

type Stored = Omit<SharedCard, 'id'> & { sent: string };

const foldersIn = async (folder: string) => (await readdir(folder).catch(() => [])).filter((name) => ID.test(name));

/** Newest first. A folder that cannot be read is left out. */
export async function listSharedCards(): Promise<SharedCard[]> {
  const cards = await Promise.all(
    (await foldersIn(SHOWN)).map(async (id) => {
      try {
        const { name, note, ratio, sent } = JSON.parse(await readFile(path.join(SHOWN, id, 'card.json'), 'utf8')) as Stored;
        return { id, name, note, ratio, sent };
      } catch {
        return null;
      }
    }),
  );
  return cards
    .filter((card) => card !== null)
    .sort((a, b) => b.sent.localeCompare(a.sent))
    .slice(0, MOST_SHOWN)
    .map(({ sent: _, ...card }) => card);
}

export async function readSharedPicture(id: string) {
  if (!ID.test(id)) return null;
  return readFile(path.join(SHOWN, id, 'picture.webp')).catch(() => null);
}

const tidy = (text: string, limit: number) => text.replace(/\s+/g, ' ').trim().slice(0, limit);

export type SaveResult = 'saved' | 'full' | 'notImage';

/** Stores a picture for review. It is drawn again, which drops hidden data such as where it was taken. */
export async function saveSharedCard(picture: Uint8Array, name: string, note: string): Promise<SaveResult> {
  if ((await foldersIn(WAITING)).length >= MOST_WAITING) return 'full';

  const drawn = await sharp(picture, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => null);
  if (!drawn) return 'notImage';

  const folder = path.join(WAITING, randomUUID());
  const card: Stored = {
    name: tidy(name, NAME_LIMIT),
    note: tidy(note, NOTE_LIMIT),
    ratio: drawn.info.width / drawn.info.height,
    sent: new Date().toISOString(),
  };
  await mkdir(folder, { recursive: true });
  // So there is somewhere to move it to.
  await mkdir(SHOWN, { recursive: true });
  await writeFile(path.join(folder, 'picture.webp'), drawn.data);
  await writeFile(path.join(folder, 'card.json'), JSON.stringify(card, null, 2));
  return 'saved';
}
