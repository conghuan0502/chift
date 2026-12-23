/*
 * A Redis database (Upstash, over its REST address), if one is connected.
 * The settings are read on each use, so tests can change them.
 */
const address = () => process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = () => process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const usesRedis = () => Boolean(address());

/** Runs one command that answers with a number. */
export async function redis(...command: string[]) {
  const response = await fetch(address()!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}` },
    body: JSON.stringify(command),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Redis: ${response.status} ${await response.text()}`);
  return ((await response.json()) as { result: number }).result;
}
