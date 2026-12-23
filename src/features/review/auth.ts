import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/*
 * One password, set as REVIEW_PASSWORD, opens the review page. There are no accounts.
 * A signed-in browser holds a ticket: when it runs out, signed with the password, so that
 * changing the password signs every browser out.
 */
export const SHORTEST_PASSWORD = 20;
export const TICKET_SECONDS = 7 * 24 * 60 * 60;

/** Without a long enough password there is no review page. */
export const reviewPassword = () => {
  const password = process.env.REVIEW_PASSWORD ?? '';
  return password.length >= SHORTEST_PASSWORD ? password : null;
};

/** Takes the same time however much of the two is alike. */
const same = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export function passwordMatches(typed: string) {
  const password = reviewPassword();
  return password !== null && same(typed, password);
}

const sign = (expires: string, password: string) => createHmac('sha256', password).update(`review:${expires}`).digest('hex');

export function makeTicket(now = Date.now()) {
  const expires = String(now + TICKET_SECONDS * 1000);
  return `${expires}.${sign(expires, reviewPassword()!)}`;
}

export function ticketValid(ticket: string | undefined, now = Date.now()) {
  const password = reviewPassword();
  const [expires, signature] = ticket?.split('.') ?? [];
  if (!password || !expires || !signature) return false;
  return same(signature, sign(expires, password)) && Number(expires) > now;
}
