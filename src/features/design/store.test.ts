import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const { canRedo, canUndo, useDesign } = await import('./store.ts');
const start = useDesign.getState();
const get = useDesign.getState;

beforeEach(() => useDesign.setState(start, true));

test('redo brings back what undo took away, one step at a time', () => {
  get().setCard({ color: 'sage' });
  get().setPhoto(null);
  assert.equal(get().undo(), 'photo');
  assert.equal(get().undo(), 'card');
  assert.equal(canUndo(get()), false);
  assert.equal(get().redo(), 'card');
  assert.equal(get().card.color, 'sage');
  assert.equal(get().redo(), 'photo');
  assert.equal(get().photo, null);
  assert.equal(canRedo(get()), false);
  assert.equal(get().redo(), null);
});

test('a new change after undo leaves nothing to redo', () => {
  get().setCard({ color: 'sage' });
  get().undo();
  get().setCard({ color: 'sky' });
  assert.equal(canRedo(get()), false);
  get().undo();
  get().redo();
  assert.equal(get().card.color, 'sky');
});

test('touching a control without changing anything keeps redo and adds no undo step', () => {
  get().setCard({ color: 'sage' });
  get().undo();
  get().checkpoint();
  assert.equal(canUndo(get()), false);
  assert.equal(canRedo(get()), true);
});

test('a change that ends where it began is not a step to undo', () => {
  get().checkpoint();
  get().patchPhoto({ x: get().photo!.x });
  assert.equal(canUndo(get()), false);
  assert.equal(get().undo(), null);
});

test('undo skips a step that changed nothing and names the part that did change', () => {
  get().setCard({ color: 'sage' });
  get().checkpoint();
  get().patchPhoto({ x: get().photo!.x });
  assert.equal(get().undo(), 'card');
  assert.equal(get().card.color, start.card.color);
});

test('undo brings back the sewing that new words started over, and redo starts it over again', () => {
  const [{ id, spec }] = get().patterns;
  get().setSewn(id, 40);
  get().checkpoint();
  get().patchPattern(id, { spec: { kind: 'text', text: 'Hi', alphabet: 'loveLetter', height: 22 } });
  assert.equal(get().sewn[id], 0);
  get().undo();
  assert.deepEqual(get().patterns[0].spec, spec);
  assert.equal(get().sewn[id], 40);
  get().redo();
  assert.equal(get().sewn[id], 0);
});

test('undo keeps what was sewn after the change', () => {
  const [{ id }] = get().patterns;
  get().setCard({ color: 'sage' });
  get().setSewn(id, 12);
  get().undo();
  assert.equal(get().sewn[id], 12);
  get().redo();
  assert.equal(get().sewn[id], 12);
});

test('sewing after a control was only touched is still remembered', () => {
  const [{ id }] = get().patterns;
  get().checkpoint();
  get().setSewn(id, 12);
  get().removePattern(id);
  get().addPattern({ spec: { kind: 'motif', motif: 'heart' }, thread: '321', cell: 2, x: 0, y: 0 });
  get().undo();
  get().undo();
  assert.equal(get().sewn[id], 12);
});

test('undo brings back a replaced card with its sewing, and redo the other card with its own', () => {
  const [{ id }] = get().patterns;
  get().setCard({ color: 'sage' });
  get().setSewn(id, 40);
  // The same words, so the pieces have the same ids.
  get().load({ card: start.card, photo: start.photo, patterns: start.patterns });
  assert.deepEqual(get().sewn, {});
  get().setSewn(id, 5);
  get().undo();
  assert.equal(get().card.color, 'sage');
  assert.equal(get().sewn[id], 40);
  get().redo();
  assert.equal(get().card.color, start.card.color);
  assert.equal(get().sewn[id], 5);
});

test('a card opened in place of the starting one leaves nothing to undo', () => {
  get().open({ ...start, card: { ...start.card, color: 'sky' } });
  assert.equal(canUndo(get()), false);
});

test('a card opened after changes can be undone', () => {
  get().setCard({ color: 'sage' });
  get().open({ ...start, card: { ...start.card, color: 'sky' } });
  get().undo();
  assert.equal(get().card.color, 'sage');
});

test('many steps undo and redo in order, up to the limit', () => {
  for (let x = 1; x <= 50; x++) {
    get().checkpoint();
    get().patchPhoto({ x });
  }
  let steps = 0;
  while (get().undo()) steps++;
  assert.equal(steps, 40);
  assert.equal(get().photo?.x, 10);
  while (get().redo()) steps--;
  assert.equal(steps, 0);
  assert.equal(get().photo?.x, 50);
});

test('ticks in the guide stay with a changed card, and go with a replaced one', () => {
  get().setMade('holes', true);
  get().setCard({ color: 'sage' });
  get().undo();
  assert.deepEqual(get().made, ['holes']);
  get().load({ card: start.card, photo: start.photo, patterns: [] });
  assert.deepEqual(get().made, []);
  get().undo();
  assert.deepEqual(get().made, ['holes']);
});

test('a tick can be set once and taken back', () => {
  get().setMade('card', true);
  get().setMade('card', true);
  assert.deepEqual(get().made, ['card']);
  get().setMade('card', false);
  assert.deepEqual(get().made, []);
});

test('only changes that are stored count as being saved', () => {
  useDesign.setState({ saving: false });
  get().select('photo');
  assert.equal(get().saving, false);
  get().setCard({ color: 'sage' });
  assert.equal(get().saving, true);
});
