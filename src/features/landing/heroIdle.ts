import { gsap } from '@/lib/gsap';
import type { EnvelopeMotion } from './envelopeMotion';
import { sendNeedle, sewPatches } from './heroBackdropMotion';
import { moveLetter } from './letterMotion';
import { RESEW } from './Resewn';

/** Seconds until the opening has been dealt out, and between two small surprises after it. */
const SETTLED = 3.4;
const PAUSE = 1.7;

/** A stitched shape gives a wobble while it is sewn again. */
export function wobble(shape: Element) {
  const art = shape.firstElementChild;
  if (art && !gsap.isTweening(art)) {
    gsap.fromTo(art, { rotation: -9, scale: 1.12 }, { rotation: 0, scale: 1, duration: 1.2, ease: 'elastic.out(1, 0.35)' });
  }
}

/** The photo drifts through its word from one side to the other. */
function sweepPhoto(word: HTMLElement) {
  const fill = word.lastElementChild;
  const { offsetWidth: width, offsetHeight: height } = word;
  // Pointing at the word overwrites this and takes over.
  gsap.fromTo(fill, { '--x': '0px', '--y': `${height * 0.4}px` }, { '--x': `${width}px`, '--y': `${height * 0.6}px`, duration: 3.6, ease: 'sine.inOut' });
  gsap.fromTo(fill, { '--r': '0px' }, { '--r': `${width * 0.26}px`, duration: 1.8, ease: 'sine.out', repeat: 1, yoyo: true });
}

/**
 * What the opening does while nobody touches it: patches are sewn on the paper, a needle
 * passes by, and the envelopes, shapes and words take turns. Everything hangs on one clock,
 * which stands still while the opening is off the screen.
 */
export function playIdle(hero: HTMLElement, envelopes: EnvelopeMotion[], { patches, photo }: { patches: number; photo: boolean }) {
  const find = gsap.utils.selector(hero);
  const clock = gsap.timeline({ autoRemoveChildren: true });
  const cleanups: (() => void)[] = [];
  const after = (seconds: number, act: () => void) => clock.call(act, undefined, clock.time() + seconds);

  const shapes = (find('[data-resewn]') as HTMLElement[]).filter((shape) => shape.offsetWidth);
  shapes.forEach((shape, i) => {
    const sway = { y: i % 2 ? 7 : -7, rotation: i % 2 ? '+=4' : '-=4', duration: 2.6 + i * 0.35, ease: 'sine.inOut', repeat: -1, yoyo: true };
    // The long stitched word is read, so it stays level.
    clock.to(shape, shape.offsetWidth > 200 ? { ...sway, rotation: 0, y: 3 } : sway, 0);
  });
  clock.fromTo(find('[data-sway]'), { y: -9 }, { y: 9, duration: 4.5, ease: 'sine.inOut', repeat: -1, yoyo: true }, 0);

  const isBusy = (element: Element) => element.matches(':hover, :focus-within');
  const inTurn = <T>(items: T[], act: (item: T) => void) => {
    const next = gsap.utils.shuffle([...items]);
    let turn = 0;
    return () => {
      if (next.length) act(next[turn++ % next.length]);
    };
  };

  const resew = inTurn(shapes, (shape) => {
    if (isBusy(shape)) return;
    shape.dispatchEvent(new Event(RESEW));
    wobble(shape);
  });
  const ripple = inTurn(find('[data-word]'), (word) =>
    word.querySelectorAll('[data-letter]').forEach((letter, i) => after(i * 0.08, () => moveLetter(letter))),
  );
  const peek = inTurn(envelopes, (envelope) => {
    const { place, rest, timeline } = envelope;
    // One that is wide open has nothing left to show.
    if (isBusy(place) || timeline.progress() > 0.9) return;
    envelope.moveTo(rest < 0.5 ? 0.56 : rest + 0.2, { duration: 1, ease: 'power2.inOut' });
    after(2, () => !isBusy(place) && envelope.close());
  });
  const sweep = inTurn(photo ? (find('[data-photo]') as HTMLElement[]) : [], (word) => !isBusy(word) && sweepPhoto(word));

  const acts = [peek, resew, ripple, peek, resew, sweep];
  let turn = 0;
  const act = () => {
    acts[turn++ % acts.length]();
    after(PAUSE, act);
  };

  const [layer] = find('[data-patches]');
  const [sewing] = find('[data-sewing]');
  after(1, () => cleanups.push(sewPatches(clock, hero, layer, patches)));
  after(2.2, () => cleanups.push(sendNeedle(clock, hero, sewing)));
  after(SETTLED, act);

  const watcher = new IntersectionObserver(([entry]) => void clock.paused(!entry.isIntersecting));
  watcher.observe(hero);
  return () => {
    watcher.disconnect();
    clock.kill();
    cleanups.forEach((cleanup) => cleanup());
  };
}
