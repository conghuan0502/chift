import { cookies } from 'next/headers';
import { makeTicket, TICKET_SECONDS, ticketValid } from './auth.ts';

const COOKIE = 'chift-review';

export const isSignedIn = async () => ticketValid((await cookies()).get(COOKIE)?.value);

export async function startSession() {
  (await cookies()).set(COOKIE, makeTicket(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: TICKET_SECONDS,
    path: '/',
  });
}

export const endSession = async () => void (await cookies()).delete(COOKIE);
