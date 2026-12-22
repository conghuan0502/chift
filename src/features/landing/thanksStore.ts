import { randomUUID } from 'node:crypto';
import { access, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/*
 * One empty file for every device that said thanks, so two at the same moment are both counted.
 *
 * Like the shared cards, this needs a server that keeps its disk. On a host that does not,
 * swap the functions below for a database.
 */
const ROOT = path.join(/* turbopackIgnore: true */ process.env.THANKS_DIR ?? path.join(process.cwd(), 'data', 'thanks'));

const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function countThanks() {
  return (await readdir(ROOT).catch(() => [])).filter((name) => ID.test(name)).length;
}

export async function hasThanked(device: string | undefined) {
  if (!device || !ID.test(device)) return false;
  return access(path.join(ROOT, device)).then(
    () => true,
    () => false,
  );
}

/** Counts a new device and gives it a name to be known by. */
export async function addThanks() {
  const device = randomUUID();
  await mkdir(ROOT, { recursive: true });
  await writeFile(path.join(ROOT, device), '', { flag: 'wx' });
  return device;
}
