import { redis, usesRedis } from '../../lib/redis.ts';

/*
 * Every share uses up some of the Blob store's monthly allowance (2,000 writes and listings on the
 * free plan), so only so many are taken in each day, from everybody together.
 */
export const MOST_A_DAY = 20;

const TWO_DAYS = String(2 * 24 * 60 * 60);

/**
 * Counts one more share today (UTC). False when today's are used up.
 * There is no limit without Redis, as on your own computer. When Redis fails this throws, so
 * nothing gets past the limit uncounted.
 */
export async function takeShare() {
  if (!usesRedis()) return true;
  const key = `chift:shares:${new Date().toISOString().slice(0, 10)}`;
  const count = await redis('INCR', key);
  if (count === 1) await redis('EXPIRE', key, TWO_DAYS);
  return count <= MOST_A_DAY;
}
