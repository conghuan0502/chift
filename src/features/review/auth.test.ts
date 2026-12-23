import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeTicket, passwordMatches, TICKET_SECONDS, ticketValid } from './auth.ts';

const PASSWORD = 'a-long-password-for-tests';

test('has no way in without a long password', () => {
  delete process.env.REVIEW_PASSWORD;
  assert.equal(passwordMatches(''), false);
  process.env.REVIEW_PASSWORD = 'short';
  assert.equal(passwordMatches('short'), false);
});

test('takes only the right password and an honest, fresh ticket', () => {
  process.env.REVIEW_PASSWORD = PASSWORD;
  assert.equal(passwordMatches(PASSWORD), true);
  assert.equal(passwordMatches(`${PASSWORD}x`), false);

  const ticket = makeTicket(0);
  assert.equal(ticketValid(ticket, 1), true);
  assert.equal(ticketValid(ticket, TICKET_SECONDS * 1000), false);
  const [expires, signature] = ticket.split('.');
  assert.equal(ticketValid(`${Number(expires) + 1}.${signature}`, 1), false);
  assert.equal(ticketValid('nonsense', 1), false);
  assert.equal(ticketValid(undefined, 1), false);

  process.env.REVIEW_PASSWORD = 'another-long-password-for-tests';
  assert.equal(ticketValid(ticket, 1), false);
});
