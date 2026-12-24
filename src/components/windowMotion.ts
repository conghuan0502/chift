'use client';

import { canAnimate, gsap } from '@/lib/gsap';

type Origin = Element | null | (() => Element | null);

const origins = new WeakMap<HTMLDialogElement, Origin>();

/** A wide window turns less, or its corners would swing across the page. */
const turn = gsap.utils.pipe(gsap.utils.clamp(480, 1120), gsap.utils.mapRange(480, 1120, 10, 3));

/** What a window grows out of and drops back into, as far as it can be seen. */
function originOf(box: HTMLDialogElement) {
  const origin = origins.get(box);
  const element = typeof origin === 'function' ? origin() : origin;
  return element && element !== document.body && element.isConnected && element.getClientRects().length ? element : null;
}

/** How far the middle of one thing is from the middle of another. */
function offset(box: Element, other: Element) {
  const a = box.getBoundingClientRect();
  const b = other.getBoundingClientRect();
  return { x: b.x + b.width / 2 - a.x - a.width / 2, y: b.y + b.height / 2 - a.y - a.height / 2 };
}

interface OpenOptions {
  /** What it belongs to. Without this it is the button that was just pressed. */
  from?: Origin;
  /** Moves the window in, in place of growing out of its button. */
  enter?: () => void;
}

/** Opens a window out of its button, and sews its edge. */
export function openWindow(box: HTMLDialogElement, { from, enter }: OpenOptions = {}) {
  if (!box.open) {
    origins.set(box, from ?? document.activeElement);
    box.showModal();
    // However it is closed, the next time starts clean.
    box.addEventListener(
      'close',
      () => {
        gsap.killTweensOf(box);
        gsap.set(box, { clearProps: 'all' });
        delete box.dataset.leaving;
      },
      { once: true },
    );
  }
  if (!canAnimate()) return;
  gsap.fromTo(box.querySelector(':scope > svg [data-edge]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, delay: 0.25, ease: 'power1.inOut' });
  if (enter) {
    enter();
    return;
  }
  const origin = originOf(box);
  gsap.from(box, {
    ...(origin ? { ...offset(box, origin), scale: 0.12 } : { y: 60, scale: 0.9 }),
    rotation: -turn(box.offsetWidth),
    opacity: 0,
    duration: 0.6,
    ease: 'back.out(1.3)',
    clearProps: 'transform,opacity',
  });
}

/** Drops a window back into its button and closes it. `after` runs once the page can be used again. */
export function leaveWindow(box: HTMLDialogElement | null, after?: () => void) {
  if (!box?.open || 'leaving' in box.dataset) return;
  const close = () => {
    box.close();
    after?.();
  };
  if (!canAnimate()) {
    close();
    return;
  }
  box.dataset.leaving = '';
  const origin = originOf(box);
  const { x, y } = origin ? offset(box, origin) : { x: 0, y: 60 };
  gsap.to(box, {
    x: Number(gsap.getProperty(box, 'x')) + x,
    y: Number(gsap.getProperty(box, 'y')) + y,
    scale: origin ? 0.12 : 0.9,
    rotation: turn(box.offsetWidth),
    opacity: origin ? 0.2 : 0,
    duration: origin ? 0.4 : 0.25,
    ease: 'power2.in',
    overwrite: true,
    onComplete: close,
  });
}
