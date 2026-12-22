import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type ExploreItem, mix } from './items.ts';

const cards = (letter: string, count: number) =>
  Array.from({ length: count }, (_, index): ExploreItem => ({ id: `${letter}${index}`, name: '', note: '', ratio: 1 }));

test('mixing keeps every card exactly once', () => {
  for (const [ideas, shared] of [[17, 0], [17, 1], [17, 5], [17, 17], [17, 60], [3, 2]]) {
    const all = mix(cards('i', ideas), cards('s', shared)).map(({ id }) => id);
    assert.equal(all.length, ideas + shared);
    assert.equal(new Set(all).size, ideas + shared);
  }
});
