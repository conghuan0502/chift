import { randomUUID } from 'node:crypto';
import { access, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/*
 * Every device that said thanks, by name, so two at the same moment are both counted.
 *
 * With a Redis database connected (Upstash, over its REST address) they are kept in one set there.
 * A host such as Vercel needs this, as it does not let the app write files.
 * Without one they are kept on disk, one empty file each.
 */
const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'chift:thanks';

const ROOT = path.join(/* turbopackIgnore: true */ process.env.THANKS_DIR ?? path.join(process.cwd(), 'data', 'thanks'));

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

async function redis(...command: string[]) {
  const response = await fetch(REDIS_URL!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(command),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Redis: ${response.status} ${await response.text()}`);
  return ((await response.json()) as { result: number }).result;
}

export async function countThanks() {
  if (REDIS_URL) return redis('SCARD', KEY);
  return (await readdir(ROOT).catch(() => [])).filter((name) => ID.test(name)).length;
}

export async function hasThanked(device: string | undefined) {
  if (!device || !ID.test(device)) return false;
  if (REDIS_URL) return (await redis('SISMEMBER', KEY, device)) === 1;
  return access(path.join(ROOT, device)).then(
    () => true,
    () => false,
  );
}

/** Counts a new device and gives it a name to be known by. */
export async function addThanks() {
  const device = randomUUID();
  if (REDIS_URL) {
    await redis('SADD', KEY, device);
  } else {
    await mkdir(ROOT, { recursive: true });
    await writeFile(path.join(ROOT, device), '', { flag: 'wx' });
  }
  return device;
}
