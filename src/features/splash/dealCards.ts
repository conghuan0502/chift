import { gsap } from '@/lib/gsap';
import { uncover } from './cover';

/** Seconds between two cards that are thrown down, and how long the full stack lies still. */
const BEAT = 0.13;
const LOOK = 0.24;

/** How each card lies in the stack: degrees, and its distance from the middle as a share of its own size. */
const STACK = [
  { lean: -4, x: -0.05, y: 0.03 },
  { lean: 5, x: 0.05, y: -0.03 },
  { lean: -2, x: 0.02, y: 0.04 },
  { lean: 6, x: -0.04, y: -0.02 },
  { lean: -6, x: 0.04, y: 0.02 },
  { lean: 2.5, x: 0, y: 0 },
];

/** Moments of the deal that are rehearsed, one in each frame: every card thrown down, and the ring opening. */
const REHEARSED = [0.02, 0.15, 0.28, 0.41, 0.54, 0.67, 1.1, 1.6, 1.75, 2.1];

/** After it the browser has to keep up for so many frames in a row, of at most so many milliseconds. It gets no longer than its patience. */
const STEADY = { frames: 4, ms: 40, patience: 1200 };

/**
 * Plays the deal once while it is too faint to see. What a browser draws for the first time can take
 * much longer than a frame, and this way it happens before the first card is thrown.
 */
function rehearse(timeline: gsap.core.Timeline, isWanted: () => boolean, done: () => void) {
  const start = performance.now();
  let last = start;
  let frame = 0;
  let steady = 0;
  const next = () => {
    if (!isWanted()) return;
    const now = performance.now();
    steady = now - last <= STEADY.ms ? steady + 1 : 0;
    last = now;
    const isThrough = frame >= REHEARSED.length && steady >= STEADY.frames;
    if (isThrough || now - start > STEADY.patience) return done();
    timeline.time(REHEARSED[frame++ % REHEARSED.length]);
    requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}

/** Degrees from the top at which the last card stands in the ring, and how far the ring turns while it is seen. */
const LAST_SLOT = -30;
const DRIFT = 9;

/** The part of the window below the header. */
function stageOf(hero: HTMLElement) {
  const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const width = hero.clientWidth;
  const height = window.innerHeight - top;
  return { width, height, x: hero.getBoundingClientRect().left + width / 2, y: top + height / 2 };
}

/**
 * The cards of the opening are thrown down one by one, large and on top of each other. The stack turns
 * open into a ring, and from there every card flies to its own envelope while the page comes in.
 * These are the real cards of the page, so nothing has to be swapped when they land.
 */
export function dealCards(splash: HTMLElement, hero: HTMLElement, pile: HTMLElement) {
  const places = gsap.utils.toArray<HTMLElement>('[data-place]', pile);
  const faces = places.map((place) => place.querySelector('[data-face]') as HTMLElement);
  const sleeves = pile.querySelectorAll('[data-sleeve], [data-flap]');
  // On phones the pile is a strip that rests in its middle. It cannot be scrolled while the cards are loose.
  const scroll = Math.max(0, (pile.scrollWidth - pile.clientWidth) / 2);
  pile.scrollLeft = 0;
  hero.dataset.dealing = 'warming';

  const stage = stageOf(hero);
  const reach = Math.min(stage.width, stage.height) * 0.47;
  const cards = faces.map((face, i) => {
    const box = places[i].getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = face;
    const large = Math.min((stage.height * 0.8) / height, (stage.width * 0.84) / width);
    const slot = LAST_SLOT + ((i + 1) * 360) / faces.length;
    const lie = STACK[i % STACK.length];
    return {
      face,
      tilt: Number(face.dataset.tilt),
      // From its place in the pile to the middle of the stage.
      x: stage.x - (box.left + box.width / 2),
      y: stage.y - (box.top + box.height / 2),
      width: width * large,
      lie: { x: lie.x * width * large, y: lie.y * height * large, lean: lie.lean },
      large,
      small: (reach * 0.8) / Math.max(width, height),
      slot: slot > 180 ? slot - 360 : slot,
    };
  });

  const ring = { open: 0, turn: 0 };
  const { interpolate } = gsap.utils;
  const placeInRing = () => {
    for (const { face, x, y, lie, large, small, slot } of cards) {
      const angle = interpolate(lie.lean, slot, ring.open) + ring.turn;
      const radians = (angle * Math.PI) / 180;
      const radius = reach * 0.6 * ring.open;
      gsap.set(face, {
        x: x + lie.x * (1 - ring.open) + Math.sin(radians) * radius,
        y: y + lie.y * (1 - ring.open) - Math.cos(radians) * radius,
        rotation: angle,
        scale: interpolate(large, small, ring.open),
      });
    }
  };

  const finish = () => {
    delete hero.dataset.dealing;
    pile.scrollLeft = scroll;
    gsap.set(faces, { x: 0 });
    gsap.set(places, { clearProps: 'zIndex' });
    splash.removeAttribute('data-state');
  };

  gsap.set(faces, { autoAlpha: 0 });
  gsap.set(places, { zIndex: (i) => i + 1 });

  const timeline = gsap.timeline({ paused: true, onComplete: finish });
  cards.forEach(({ face, x, y, lie, large, width }, i) => {
    const side = i % 2 ? 1 : -1;
    timeline.set(face, { autoAlpha: 1 }, i * BEAT).fromTo(
      face,
      { x: x + lie.x + side * width * 0.34, y: y + lie.y, rotation: lie.lean + side * 11, scale: large * 1.05 },
      { x: x + lie.x, y: y + lie.y, rotation: lie.lean, scale: large, duration: 0.36, ease: 'expo.out', immediateRender: false },
      i * BEAT,
    );
  });

  timeline
    .addLabel('ring', `+=${LOOK}`)
    .to(ring, { open: 1, duration: 0.8, ease: 'power3.inOut', onUpdate: placeInRing }, 'ring')
    .to(ring, { turn: DRIFT, duration: 0.75, ease: 'sine.in', onUpdate: placeInRing }, 'ring+=0.4')
    .addLabel('fly')
    .set(places, { clearProps: 'zIndex' }, 'fly+=0.3')
    .to(faces, { x: -scroll, y: 0, scale: 1, duration: 0.85, ease: 'expo.inOut', stagger: 0.025 }, 'fly')
    .to(faces, { rotation: (i) => cards[i].tilt, duration: 1.05, ease: 'power3.inOut', stagger: 0.025 }, 'fly')
    .addLabel('land', 'fly+=0.5')
    .call(
      () => {
        hero.dataset.dealing = 'landing';
        uncover(splash);
      },
      undefined,
      'land',
    )
    .to(splash, { autoAlpha: 0, duration: 0.3, ease: 'none' }, 'land')
    .to(sleeves, { autoAlpha: 1, duration: 0.12, ease: 'none' }, 'land+=0.05')
    .from(pile.querySelectorAll('[data-pocket]'), { yPercent: 45, duration: 0.6, stagger: 0.025, clearProps: 'transform' }, 'land+=0.05');

  rehearse(
    timeline,
    // Not when the page was left meanwhile.
    () => hero.dataset.dealing === 'warming',
    () => {
      // The envelopes took part in the rehearsal. From here on they wait for the cards to land.
      gsap.set(sleeves, { autoAlpha: 0 });
      hero.dataset.dealing = 'covered';
      timeline.time(0).play();
    },
  );
  return timeline;
}

/** Puts the opening back as it was when the page is left halfway. */
export const stopDealing = (hero: HTMLElement) => void delete hero.dataset.dealing;
