import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { createTranslator } from 'next-intl';
import messages from '../../../messages/en.json' with { type: 'json' };
import type { Design } from '../design/types.ts';

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const steps = await import('./steps.ts');
const t = createTranslator({ locale: 'en', messages });
const planSteps = (value: Design) => steps.planSteps(value, t);
const { IDEAS } = await import('../design/ideas.ts');
const { design } = IDEAS[0];

test('supplies come first, and every word gets its own step between piercing and finishing', () => {
  assert.deepEqual(planSteps(design).map((s) => s.kind), ['supplies', 'card', 'photo', 'holes', 'sew', 'sew', 'finish']);
});

test('without a photo there is no photo step', () => {
  assert.ok(!planSteps({ ...design, photo: null }).some((s) => s.kind === 'photo'));
});

test('photo position is written from the card edges', () => {
  const photo = { ...design.photo!, x: -4, y: 0 };
  const step = planSteps({ ...design, photo }).find((s) => s.kind === 'photo');
  assert.ok(step && 'body' in step && step.body.at(-1)!.startsWith('Place it 4 mm over the left edge and level with the top edge.'));
});

test('lines on the card get their own step before cutting', () => {
  const card = { ...design.card, lines: 'poster', lineColor: 'red' } as const;
  const [, lines, cut] = planSteps({ ...design, card });
  assert.deepEqual([lines.kind, cut.kind], ['lines', 'card']);
  assert.ok('body' in lines && lines.body[0].includes('grey edge') && lines.body[1].includes('(red)'));
  const a4 = planSteps({ ...design, card: { ...card, size: 'a4' } })[1];
  assert.ok('body' in a4 && !a4.body[0].includes('grey edge'));
});

const plan = planSteps(design);
const [first, second] = design.patterns;
const at = (progress: { sewn?: Record<string, number>; made?: string[] }) => plan[steps.resumeAt(plan, { sewn: {}, made: [], ...progress })].id;

test('a new card opens at the first step', () => {
  assert.equal(at({}), 'supplies');
  // Things on the list are not steps of their own.
  assert.equal(at({ made: ['supplies.card'] }), 'supplies');
});

test('someone who comes back goes on after the last step they finished', () => {
  assert.equal(at({ made: ['supplies', 'card'] }), 'photo');
  // A step that was skipped was skipped on purpose.
  assert.equal(at({ made: ['photo'] }), 'holes');
  assert.equal(at({ made: ['holes'] }), first.id);
});

test('a word that was begun comes before anything else', () => {
  assert.equal(at({ sewn: { [first.id]: 12 }, made: ['holes'] }), first.id);
  assert.equal(at({ sewn: { [second.id]: 12 }, made: ['holes'] }), second.id);
});

test('a word that was left out is not forgotten', () => {
  assert.equal(at({ sewn: { [second.id]: 80 }, made: ['holes', second.id] }), first.id);
  assert.equal(at({ sewn: { [first.id]: 80, [second.id]: 80 }, made: ['holes', first.id, second.id] }), 'finish');
});

test('words that were changed after they were stitched are not done any more', () => {
  const word = plan.find((step) => step.id === first.id)!;
  assert.equal(steps.isDone(word, { sewn: { [first.id]: 80 }, made: [first.id] }), true);
  assert.equal(steps.isDone(word, { sewn: { [first.id]: 0 }, made: [first.id] }), false);
});
