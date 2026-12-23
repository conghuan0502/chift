import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const { isInProgress, isSampleWords, isStartingCard, isUntouched } = await import('./untouched.ts');
const { ideasFor } = await import('./ideas.ts');

const start = ideasFor('en')[0].design;
const [word] = start.patterns;

test('a ready-made card nobody changed can be replaced, in any language', () => {
  for (const locale of ['en', 'vi'] as const) {
    for (const { design } of ideasFor(locale)) {
      // As it comes back from the browser's storage.
      assert.equal(isUntouched({ ...(JSON.parse(JSON.stringify(design)) as typeof design), sewn: {} }), true);
    }
    assert.equal(isStartingCard({ ...ideasFor(locale)[0].design, sewn: {} }), true);
  }
  assert.equal(isStartingCard({ ...ideasFor('en')[1].design, sewn: {} }), false);
});

test('a change to the card, photo or stitches makes it someone’s own', () => {
  assert.equal(isUntouched({ ...start, card: { ...start.card, color: 'sage' }, sewn: {} }), false);
  assert.equal(isUntouched({ ...start, photo: null, sewn: {} }), false);
  assert.equal(isUntouched({ ...start, patterns: start.patterns.slice(1), sewn: {} }), false);
});

test('a card that is being sewn is someone’s own, even without a change', () => {
  assert.equal(isUntouched({ ...start, sewn: { [word.id]: 1 } }), false);
  assert.equal(isStartingCard({ ...start, sewn: { [word.id]: 1 } }), false);
  assert.equal(isUntouched({ ...start, sewn: { [word.id]: 0, 'no longer there': 5 } }), true);
});

test('sample words stop being samples once they are edited, moved or sewn', () => {
  assert.equal(isSampleWords(word, {}), true);
  assert.equal(isSampleWords(word, { [word.id]: 1 }), false);
  assert.equal(isSampleWords({ ...word, x: word.x + 1 }, {}), false);
  assert.equal(isSampleWords({ ...word, spec: { kind: 'text', text: 'Dear Lan', alphabet: 'loveLetter', height: 22 } }, {}), false);
});

test('a card with pierced holes is being made, also before the first stitch', () => {
  assert.equal(isInProgress({ ...start, sewn: {}, made: ['supplies', 'card'] }), false);
  assert.equal(isInProgress({ ...start, sewn: {}, made: ['holes'] }), true);
  assert.equal(isUntouched({ ...start, sewn: {}, made: ['holes'] }), false);
});
