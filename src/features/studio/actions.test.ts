import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

/** Stands in for the web fonts, which only Next.js can load. */
const NO_FONTS = `data:text/javascript,${encodeURIComponent('const font = () => ({ style: { fontFamily: "none" } }); export { font as Anton, font as Bungee, font as Great_Vibes, font as Jacquard_12, font as Jersey_10, font as Lobster, font as Pacifico, font as Patrick_Hand, font as Pinyon_Script, font as Playball, font as Playfair_Display, font as Press_Start_2P };')}`;

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'next/font/google') return { url: NO_FONTS, shortCircuit: true };
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const { useDesign } = await import('../design/store.ts');
const { cardSize, photoHeight } = await import('../design/cards.ts');
const { putBack, resizeCard } = await import('./actions.ts');
const { findProblems } = await import('./checks.ts');
const { isInside } = await import('./geometry.ts');

// The starting card, whose words were drawn beforehand and need no browser.
const start = useDesign.getState();
const get = useDesign.getState;
beforeEach(() => useDesign.setState(start, true));

const offCard = async () => (await findProblems(get())).filter((p) => p.kind === 'offCard').length;

test('every size and direction keeps the whole design on the card', async () => {
  for (const size of ['a5', 'photo5x7', 'a4', 'square'] as const) {
    for (const orientation of ['landscape', 'portrait'] as const) {
      useDesign.setState(start, true);
      await resizeCard({ size, orientation });
      assert.equal(await offCard(), 0, `${size} ${orientation}`);
      const photo = get().photo!;
      assert.ok(isInside({ ...photo, height: photoHeight(photo) }, cardSize(get().card)), `photo on ${size} ${orientation}`);
    }
  }
});

test('a new size is one step to undo', async () => {
  assert.equal(await resizeCard({ orientation: 'landscape' }), true);
  get().undo();
  const { card, photo, patterns } = get();
  assert.deepEqual({ card, photo, patterns }, { card: start.card, photo: start.photo, patterns: start.patterns });
});

test('a larger card only moves the design to its middle', async () => {
  assert.equal(await resizeCard({ size: 'a4' }), false);
  assert.equal(get().photo!.width, start.photo!.width);
  assert.equal(get().patterns[0].cell, start.patterns[0].cell);
});

test('a word that was moved over the edge comes back in one step', async () => {
  const [word] = get().patterns;
  get().patchPattern(word.id, { x: 120 });
  assert.equal(await offCard(), 1);
  assert.equal(await putBack(word), true);
  assert.equal(await offCard(), 0);
  get().undo();
  assert.equal(get().patterns[0].x, 120);
});

test('a piece that was removed in the meantime is not brought back', async () => {
  const [word] = get().patterns;
  get().patchPattern(word.id, { x: 120 });
  const moving = putBack(word);
  get().removePattern(word.id);
  assert.equal(await moving, false);
  assert.ok(!get().patterns.some((p) => p.id === word.id));
});
