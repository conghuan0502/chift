import { gsap } from '@/lib/gsap';
import '@/lib/gsapPlugins/physics2d';

/** Share of the way at which the flap has turned over, and at which the card starts to rise. */
const UPRIGHT = 0.26;
const RISE = 0.36;

/** Flap up, card still down: how the envelopes catch the cards of the splash. */
const CATCHING = RISE;

/**
 * Everything between closed (0) and open (1) as one continuous movement. Any point in it
 * is a pose to rest in, and it can turn around at any moment without a jump.
 */
function envelopeTimeline(place: HTMLElement) {
  const find = gsap.utils.selector(place);
  const flap = find('[data-flap]');
  gsap.set(flap, { transformPerspective: 1100, transformOrigin: '50% 0%' });
  return gsap
    .timeline({ paused: true, defaults: { ease: 'none' } })
    .to(flap, { rotationX: 180, duration: UPRIGHT * 2 }, 0)
    .set(find('[data-flap-outside]'), { autoAlpha: 0 }, UPRIGHT)
    .set(find('[data-flap-inside]'), { autoAlpha: 1 }, UPRIGHT)
    .set(flap, { zIndex: 1 }, UPRIGHT)
    .to(find('[data-letter-card]'), { yPercent: -62, rotation: -2, duration: 1 - RISE, ease: 'sine.inOut' }, RISE);
}

/** A few stitches jump out of the opening and fall. */
function throwStitches(bits: Element[]) {
  const { random } = gsap.utils;
  gsap.killTweensOf(bits);
  gsap.set(bits, { x: 0, y: 0, rotation: 0, autoAlpha: 1 });
  bits.forEach((bit) =>
    gsap.to(bit, {
      duration: 1.5,
      ease: 'none',
      rotation: random(-320, 320),
      physics2D: { velocity: random(240, 460), angle: random(-145, -35), gravity: 720 },
    }),
  );
  gsap.to(bits, { autoAlpha: 0, duration: 0.4, delay: 1.05 });
}

export type EnvelopeMotion = ReturnType<typeof createEnvelope>;

function createEnvelope(place: HTMLElement) {
  const timeline = envelopeTimeline(place);
  const rest = Number(place.dataset.rest);
  const bits = gsap.utils.toArray<Element>('[data-bit]', place);
  const moveTo = (progress: number, vars: gsap.TweenVars = {}) =>
    gsap.to(timeline, {
      progress,
      // The further it has to go, the longer it takes.
      duration: 0.6 + Math.abs(progress - timeline.progress()) * 0.7,
      ease: 'power2.out',
      overwrite: true,
      ...vars,
    });
  return {
    place,
    timeline,
    rest,
    moveTo,
    open() {
      if (bits.length && timeline.progress() < 0.1) gsap.delayedCall(0.4, throwStitches, [bits]);
      moveTo(1);
    },
    close: () => moveTo(rest, { ease: 'power2.inOut' }),
    destroy: () => gsap.killTweensOf(timeline),
  };
}

/** Puts every envelope in its own resting pose, one after the other once the pile is spread out or its cards have landed. */
export function restEnvelopes(places: HTMLElement[], dealt: boolean) {
  const envelopes = places.map(createEnvelope);
  envelopes.forEach((envelope, i) => {
    if (dealt) envelope.timeline.progress(CATCHING);
    if (envelope.rest === envelope.timeline.progress()) return;
    envelope.moveTo(envelope.rest, { delay: (dealt ? 0.55 : 1) + i * 0.09, duration: 1.1, ease: 'power2.inOut' });
  });
  return envelopes;
}

/** Opens for the pointer or the keyboard. Without motion it goes straight to the pose. */
export function openOnHover(places: HTMLElement[], animated: boolean, dealt = false) {
  const envelopes = animated ? restEnvelopes(places, dealt) : places.map(createEnvelope);
  const cleanups = envelopes.map((envelope, i) => {
    const place = places[i];
    if (!animated) envelope.timeline.progress(envelope.rest);
    const open = () => (animated ? envelope.open() : envelope.timeline.progress(1));
    const close = () => (animated ? envelope.close() : envelope.timeline.progress(envelope.rest));
    const onLeave = () => !place.querySelector(':focus-visible') && close();
    const onFocus = () => place.querySelector(':focus-visible') && open();
    const onBlur = () => !place.matches(':hover') && close();

    place.addEventListener('pointerenter', open);
    place.addEventListener('pointerleave', onLeave);
    place.addEventListener('focusin', onFocus);
    place.addEventListener('focusout', onBlur);
    return () => {
      envelope.destroy();
      place.removeEventListener('pointerenter', open);
      place.removeEventListener('pointerleave', onLeave);
      place.removeEventListener('focusin', onFocus);
      place.removeEventListener('focusout', onBlur);
    };
  });
  return { envelopes, destroy: () => cleanups.forEach((cleanup) => cleanup()) };
}
