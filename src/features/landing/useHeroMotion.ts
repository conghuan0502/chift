'use client';

import { type RefObject, useRef, useSyncExternalStore } from 'react';
import { isCovered, onUncovered } from '@/features/splash/cover';
import { canAnimate, gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { SCRUB } from '@/lib/gsapPlugins/scrollTrigger';
import { openOnHover, restEnvelopes } from './envelopeMotion';
import { playIdle, wobble } from './heroIdle';
import { playLetters } from './letterMotion';
import { tiltOnHover } from './tiltOnHover';

const PHONE = '(max-width: 820px)';
const DESKTOP = '(min-width: 821px)';

/** Seconds the page can be in view and still be dealt out without looking like it starts over. */
const FRESH = 0.5;

const never = () => () => {};

/** True when the server drew this page and people have been looking at it for a while, as on a slow phone. */
function useSeenBefore() {
  const isMounted = useSyncExternalStore(never, () => true, () => false);
  const fromServer = useRef(!isMounted);
  return () => {
    const paint = performance.getEntriesByName('first-contentful-paint')[0];
    return fromServer.current && paint !== undefined && performance.now() - paint.startTime > FRESH * 1000;
  };
}

/** Brings the middle of the strip into view, gently when people already see it. */
function centrePile(pile: HTMLElement, seen: boolean) {
  const middle = (pile.scrollWidth - pile.clientWidth) / 2;
  if (!seen || !canAnimate()) {
    if (!seen || !pile.scrollLeft) pile.scrollLeft = middle;
    return;
  }
  // Someone who swiped already has chosen where to look.
  if (pile.scrollLeft) return;
  const slide = gsap.to(pile, { scrollLeft: middle, duration: 0.9, ease: 'power2.inOut' });
  const stop = () => void slide.kill();
  pile.addEventListener('pointerdown', stop, { once: true });
  return () => pile.removeEventListener('pointerdown', stop);
}

/** The pile starts as one stack and is spread out over the table, unless the splash has dealt the cards already. */
function opening(faces: HTMLElement[], pile: HTMLElement, dealt: boolean) {
  const middle = pile.getBoundingClientRect().left + pile.offsetWidth / 2;
  const fromMiddle = (face: HTMLElement) => {
    const place = (face.closest('[data-place]') as HTMLElement).getBoundingClientRect();
    return middle - (place.left + place.width / 2);
  };
  const timeline = gsap
    .timeline({ defaults: { duration: 1, ease: 'power3.out' } })
    .from('[data-letter]', { yPercent: 60, autoAlpha: 0, stagger: 0.03 }, 0)
    .from('[data-intro]', { autoAlpha: 0, duration: 0.8 }, 0.5)
    .from('[data-thread]', { drawSVG: '0%', duration: 2.6, ease: 'power1.inOut' }, 0.8);
  if (dealt) return;
  timeline
    .from(faces, { y: 90, autoAlpha: 0, duration: 0.5, stagger: 0.05 }, 0.1)
    .from(
      faces,
      { x: (_, face) => fromMiddle(face), rotation: (i) => (i % 2 ? 7 : -7), duration: 1.4, ease: 'power3.inOut' },
      0.3,
    );
}

/** The card in focus straightens and comes forward. The others make room, the nearest ones most. */
function spreadPile(pile: HTMLElement, faces: HTMLElement[]) {
  const places = faces.map((face) => face.closest('[data-place]') as HTMLElement);
  let active = -1;

  const focus = (next: number) => {
    if (next === active) return;
    active = next;
    const room = next < 0 ? 0 : places[next].offsetWidth * 0.24;
    faces.forEach((face, i) => {
      // GSAP takes over the CSS tilt, so every pose has to name it.
      const tilt = Number(face.dataset.tilt);
      const away = i - next;
      places[i].toggleAttribute('data-active', away === 0);
      const pose =
        next < 0
          ? { x: 0, y: 0, rotation: tilt, scale: 1 }
          : away === 0
            ? { x: 0, y: -8, rotation: 0, scale: 1.05 }
            : { x: (Math.sign(away) * room) / Math.abs(away) ** 0.8, y: 0, rotation: tilt + Math.sign(away), scale: 1 };
      gsap.to(face, { ...pose, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    });
  };

  const indexOf = (target: EventTarget | null) =>
    target instanceof Element ? places.indexOf(target.closest('[data-place]') as HTMLElement) : -1;
  const focused = () => (document.activeElement?.matches(':focus-visible') ? indexOf(document.activeElement) : -1);
  const onOver = (event: PointerEvent) => {
    const next = indexOf(event.target);
    if (next >= 0) focus(next);
  };
  const onLeave = () => focus(focused());
  const onFocus = () => focused() >= 0 && focus(focused());
  const onBlur = (event: FocusEvent) => indexOf(event.relatedTarget) < 0 && focus(-1);

  pile.addEventListener('pointerover', onOver);
  pile.addEventListener('pointerleave', onLeave);
  pile.addEventListener('focusin', onFocus);
  pile.addEventListener('focusout', onBlur);
  return () => {
    pile.removeEventListener('pointerover', onOver);
    pile.removeEventListener('pointerleave', onLeave);
    pile.removeEventListener('focusin', onFocus);
    pile.removeEventListener('focusout', onBlur);
    places.forEach((place) => place.removeAttribute('data-active'));
  };
}

/** A photo shows through the word “photo”, around the pointer. */
function openPhoto(word: HTMLElement) {
  const fill = word.lastElementChild as HTMLElement;
  const middle = { x: 0, y: 0 };
  const place = () => {
    fill.style.setProperty('--x', `${middle.x}px`);
    fill.style.setProperty('--y', `${middle.y}px`);
  };
  const follow = { duration: 0.35, onUpdate: place };
  const xTo = gsap.quickTo(middle, 'x', follow);
  const yTo = gsap.quickTo(middle, 'y', follow);
  const at = (event: PointerEvent) => {
    const box = word.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const onEnter = (event: PointerEvent) => {
    const [x, y] = at(event);
    // From where the pointer came in, not from where it left the last time.
    xTo(x, x);
    yTo(y, y);
    Object.assign(middle, { x, y });
    place();
    gsap.to(fill, { '--r': `${word.offsetWidth * 0.42}px`, duration: 0.7, overwrite: true });
  };
  const onMove = (event: PointerEvent) => {
    const [x, y] = at(event);
    xTo(x);
    yTo(y);
  };
  const onLeave = () => gsap.to(fill, { '--r': '0px', duration: 0.45, ease: 'power2.in', overwrite: true });
  word.addEventListener('pointerenter', onEnter);
  word.addEventListener('pointermove', onMove);
  word.addEventListener('pointerleave', onLeave);
  return () => {
    word.removeEventListener('pointerenter', onEnter);
    word.removeEventListener('pointermove', onMove);
    word.removeEventListener('pointerleave', onLeave);
  };
}

/** Stitched shapes give a wobble while they are sewn again. */
function wobbleShapes(shapes: HTMLElement[]) {
  const onEnter = (event: PointerEvent) => wobble(event.currentTarget as HTMLElement);
  shapes.forEach((shape) => shape.addEventListener('pointerenter', onEnter));
  return () => shapes.forEach((shape) => shape.removeEventListener('pointerenter', onEnter));
}

/** All motion of the opening. Without it the cards simply lie in their pile. */
export function useHeroMotion(root: RefObject<HTMLElement | null>) {
  const seenBefore = useSeenBefore();
  useGSAP(
    (_, contextSafe) => {
      const hero = root.current;
      const pile = hero?.querySelector<HTMLElement>('[data-pile]');
      const photo = hero?.querySelector<HTMLElement>('[data-photo]');
      if (!hero || !pile || !photo) return;
      const faces = gsap.utils.toArray<HTMLElement>('[data-face]');

      const start = (seen: boolean, dealt = false) => {
        const mm = gsap.matchMedia();

        // On phones the pile is a strip to swipe. It starts in the middle, as on larger screens.
        mm.add(PHONE, () => centrePile(pile, seen));

        if (!seen) mm.add(MOTION_OK, () => opening(faces, pile, dealt));

        const places = gsap.utils.toArray<HTMLElement>('[data-place]');
        mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
          const { envelopes, destroy } = openOnHover(places, true, dealt);
          const stopIdle = playIdle(hero, envelopes, { patches: 7, photo: window.matchMedia('(hover: hover)').matches });
          return () => {
            stopIdle();
            destroy();
          };
        });
        mm.add('(prefers-reduced-motion: reduce)', () => openOnHover(places, false).destroy);
        mm.add(`${MOTION_OK} and ${PHONE}`, () => {
          const envelopes = restEnvelopes(places, dealt);
          // Nothing hovers on a phone, so the closed one opens by itself once the pile has settled.
          const surprise = gsap.delayedCall(2.4, () => envelopes.find(({ rest }) => rest === 0)?.open());
          const stopIdle = playIdle(hero, envelopes, { patches: 3, photo: false });
          return () => {
            stopIdle();
            surprise.kill();
            envelopes.forEach((envelope) => envelope.destroy());
          };
        });

        mm.add(`${MOTION_OK} and ${DESKTOP}`, () => {
          const [top, bottom] = gsap.utils.toArray<HTMLElement>('[data-row]');
          const scrollTrigger = { trigger: hero, start: 'top top', end: 'bottom top', scrub: SCRUB };
          gsap.to(top, { xPercent: -5, ease: 'none', scrollTrigger });
          gsap.to(bottom, { xPercent: 5, ease: 'none', scrollTrigger });
          return spreadPile(pile, faces);
        });

        mm.add(`${MOTION_OK} and (hover: hover)`, () => {
          const cleanups = [
            tiltOnHover(faces.map((face) => face.parentElement as HTMLElement)),
            playLetters(hero),
            openPhoto(photo),
            wobbleShapes(gsap.utils.toArray<HTMLElement>('[data-resewn]')),
          ];
          return () => cleanups.forEach((cleanup) => cleanup());
        });
      };

      if (!isCovered()) return start(seenBefore());
      // The splash hands over at the moment the page shows, so nothing of the opening is missed.
      return onUncovered(contextSafe!(() => start(false, 'dealing' in hero.dataset)));
    },
    { scope: root },
  );
}
