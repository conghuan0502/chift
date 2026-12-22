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
