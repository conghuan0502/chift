import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const { EXPLORE_IDS, exploreIdeasFor, IDEAS, ideasFor, layersDesign } = await import('./ideas.ts');
const { READY_CHARTS } = await import('../stitch/readyCharts.ts');

test('photos in the Explore section are not used by any other section', () => {
  const explore = exploreIdeasFor('en');
  assert.equal(explore.length, EXPLORE_IDS.length);
  const elsewhere = [...IDEAS.filter((idea) => !explore.includes(idea)).map(({ design }) => design), layersDesign('en')];
  const used = new Set(elsewhere.map(({ photo }) => photo?.src));
  assert.deepEqual(explore.filter(({ design }) => used.has(design.photo?.src)).map(({ id }) => id), []);
});

test('the words of every ready-made card were drawn beforehand. Run `npm run charts` after changing them', () => {
  const missing = (['en', 'vi'] as const)
    .flatMap((locale) => [...ideasFor(locale).map(({ design }) => design), layersDesign(locale)])
    .flatMap(({ patterns }) => patterns.map(({ spec }) => spec))
    .flatMap((spec) => (spec.kind === 'text' ? [`${spec.alphabet}|${spec.height}|${spec.text}`] : []))
    .filter((key) => !Object.hasOwn(READY_CHARTS, key));
  assert.deepEqual(missing, []);
});
