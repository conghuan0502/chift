import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Problem } from '../studio/checks.ts';

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const { useDesign } = await import('../design/store.ts');
const { findIdea } = await import('../design/ideas.ts');
const { adviceFor, canSkip, currentStep, finishedSteps, isMoved, sampleWordsIn } = await import('./steps.ts');
const tour = await import('./store.ts');

const start = useDesign.getState();
const get = useDesign.getState;
const newTour = tour.useTourState.getState();
beforeEach(() => {
  useDesign.setState(start, true);
  tour.useTourState.setState(newTour, true);
});

const facts = (problems: Problem[] = [], moved = false) => ({ design: get(), problems, moved });
const finished = (problems?: Problem[], moved?: boolean) => finishedSteps(facts(problems, moved));
const write = (id: string, text: string) => {
  const { spec } = get().patterns.find((p) => p.id === id)!;
  if (spec.kind === 'text') get().patchPattern(id, { spec: { ...spec, text } });
};
const [first, second] = start.patterns;

test('nothing is finished on the starting card', () => {
  assert.deepEqual(finished(), []);
  assert.equal(currentStep(facts(), []), 'photo');
});

test('a photo of your own finishes the first step, and so does no photo', () => {
  get().setPhoto({ ...start.photo!, src: 'data:mine', sample: false });
  assert.deepEqual(finished(), ['photo']);
  get().undo();
  assert.deepEqual(finished(), []);
  get().setPhoto(null);
  assert.deepEqual(finished(), ['photo']);
});

test('the words are yours once no sample is left, wherever it was moved', () => {
  get().patchPattern(first.id, { x: 40, thread: '740' });
  assert.equal(sampleWordsIn(get()).length, 2);
  write(first.id, 'Happy');
  assert.deepEqual(sampleWordsIn(get()).map((p) => p.id), [second.id]);
  assert.deepEqual(finished(), []);
  write(second.id, 'birthday');
  assert.deepEqual(finished(), ['words']);
});

test('blank words and an empty card are not finished', () => {
  write(first.id, '');
  get().removePattern(second.id);
  assert.deepEqual(finished([{ kind: 'noWords', pattern: get().patterns[0] }]), []);
  get().removePattern(first.id);
  assert.deepEqual(finished(), []);
});

test('the layout stays open while a piece hangs off the card', () => {
  assert.deepEqual(finished([], true), ['layout']);
  assert.deepEqual(finished([{ kind: 'offCard', pattern: first }], true), []);
  assert.deepEqual(finished([{ kind: 'tight', pattern: first }], true), ['layout']);
});

test('steps can be skipped or finished in any order', () => {
  write(first.id, 'Happy');
  write(second.id, 'birthday');
  assert.equal(currentStep(facts(), []), 'photo');
  assert.equal(currentStep(facts(), ['photo']), 'layout');
  assert.equal(currentStep(facts([], true), ['photo']), 'start');
  assert.equal(currentStep(facts(), ['photo', 'layout']), 'start');
  // What was finished comes back when it goes wrong later.
  get().setPhoto(null);
  assert.equal(currentStep(facts([{ kind: 'offCard', pattern: first }], true), []), 'layout');
});

test('a card with nothing to stitch cannot skip the words', () => {
  assert.equal(canSkip('words', get()), true);
  assert.equal(currentStep(facts(), ['photo', 'words', 'layout']), 'start');
  get().removePattern(first.id);
  get().removePattern(second.id);
  assert.equal(canSkip('words', get()), false);
  assert.equal(currentStep(facts(), ['photo', 'words', 'layout']), 'words');
  assert.deepEqual(adviceFor('words', facts()), { about: 'nothing', pieces: [] });
});

test('each step points to what it talks about', () => {
  const off: Problem[] = [{ kind: 'offCard', pattern: second }];
  assert.deepEqual(adviceFor('photo', facts()), { about: 'photo', pieces: ['photo'] });
  assert.deepEqual(adviceFor('words', facts()), { about: 'sampleWords', pieces: [first.id, second.id] });
  assert.deepEqual(adviceFor('layout', facts()), { about: 'layout', pieces: [first.id] });
  assert.deepEqual(adviceFor('layout', facts(off)), { about: 'offCard', pieces: [second.id] });
  assert.deepEqual(adviceFor('start', facts(off)), { about: 'start', pieces: [] });
  write(first.id, 'Happy');
  assert.deepEqual(adviceFor('words', facts()), { about: 'sampleWords', pieces: [second.id] });
  write(second.id, ' ');
  assert.deepEqual(adviceFor('words', facts([{ kind: 'noWords', pattern: second }])), { about: 'blankWords', pieces: [second.id] });
});

/** True when the change counts as arranging the card. */
const moves = (change: () => void) => {
  const before = get();
  change();
  return isMoved(before, get());
};

test('moving, turning and resizing count as arranging', () => {
  assert.equal(moves(() => get().patchPattern(first.id, { x: 20 })), true);
  assert.equal(moves(() => get().patchPattern(first.id, { angle: 10 })), true);
  assert.equal(moves(() => get().patchPattern(first.id, { cell: 1.5 })), true);
  assert.equal(moves(() => get().patchPhoto({ width: 80 })), true);
});

test('other changes do not', () => {
  assert.equal(moves(() => write(first.id, 'Hello')), false);
  assert.equal(moves(() => get().patchPattern(first.id, { thread: '740' })), false);
  assert.equal(moves(() => get().patchPhoto({ mono: false })), false);
  assert.equal(moves(() => get().patchPhoto({ crop: 'square', width: 70 })), false);
  assert.equal(moves(() => get().removePattern(first.id)), false);
  assert.equal(moves(() => get().setCard({ color: 'sage' })), false);
  assert.equal(moves(() => get().load(findIdea('trip', 'en')!.design)), false);
});

const status = () => tour.useTourState.getState().status;

test('the tour starts for a ready-made card, and never for a card of your own', () => {
  tour.meetTour();
  assert.equal(status(), 'running');
  tour.useTourState.setState(newTour, true);
  write(first.id, 'Hello');
  tour.meetTour();
  assert.equal(status(), 'over');
});

test('the guide ends a tour that is running, but not one that is still to come', () => {
  tour.finishTour();
  assert.equal(status(), 'new');
  tour.meetTour();
  tour.finishTour();
  assert.equal(status(), 'over');
  // Coming back to a ready-made card does not start it again.
  tour.meetTour();
  assert.equal(status(), 'over');
});

test('a closed tour goes on where it was, and a finished one starts over', () => {
  const skipped = () => tour.useTourState.getState().skipped;
  tour.showTour();
  tour.skipStep('photo');
  tour.skipStep('photo');
  tour.closeTour();
  tour.showTour();
  assert.deepEqual(skipped(), ['photo']);
  tour.finishTour();
  tour.showTour();
  assert.deepEqual(skipped(), []);
});

test('another card has its own steps, but the hints were seen', () => {
  tour.showTour();
  tour.skipStep('photo');
  tour.useTourState.setState({ moved: true, undoShown: true });
  tour.restartSteps();
  assert.deepEqual(tour.useTourState.getState(), { ...newTour, status: 'running', undoShown: true });
});
