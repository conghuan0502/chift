import { cookies } from 'next/headers';
import { addThanks, countThanks, hasThanked } from '@/features/landing/thanksStore';

/** Remembers a device that said thanks. It is only set once somebody presses the button. */
const COOKIE = 'chift-thanks';
/** The longest browsers allow. */
const MAX_AGE = 400 * 24 * 60 * 60;

const reply = async (thanked: boolean) => Response.json({ count: await countThanks(), thanked }, { headers: { 'Cache-Control': 'no-store' } });

export async function GET() {
  return reply(await hasThanked((await cookies()).get(COOKIE)?.value));
}

/** Counts a device once. Asking again changes nothing. */
export async function POST() {
  const jar = await cookies();
  if (!(await hasThanked(jar.get(COOKIE)?.value))) {
    jar.set(COOKIE, await addThanks(), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: MAX_AGE,
      path: '/',
    });
  }
  return reply(true);
}
