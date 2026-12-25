'use client';

import type { RefObject } from 'react';
import { canAnimate, gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { MotionPathPlugin } from '@/lib/gsapPlugins/motionPath';
import { SCRUB, ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';
import { SplitText } from '@/lib/gsapPlugins/splitText';
import { tiltOnHover } from './tiltOnHover';

/** How far down the screen the needle works. */
const NEEDLE_LINE = 0.62;

/** Same breakpoint as Ideas.module.css. */
const PHONE = 720;

/** Cards up to this width have a caption the thread must go around. */
const NARROW_CARD = 440;

/** Letters rise out of the line they stand on. */
function revealTitle(title: HTMLElement) {
  SplitText.create(title, {
    type: 'words,chars',
    mask: 'words',
    autoSplit: true,
    onSplit: ({ chars }) =>
      gsap.from(chars, {
        yPercent: 110,
        rotation: 8,
        duration: 0.9,
        stagger: 0.035,
        scrollTrigger: { trigger: title, start: 'top 82%' },
      }),
  });
}

/** Each card lands on the table at its own angle, then straightens. It is sewn after that, because drawing on a card that moves makes it stutter. */
function dealCards(cards: HTMLElement[], onLand: (index: number) => void) {
  cards.forEach((card, i) => {
    const side = i % 2 ? 1 : -1;
    gsap.from(card, {
      y: 150,
      x: side * 60,
      rotation: side * 9,
      autoAlpha: 0,
      duration: 0.95,
      ease: 'back.out(1.25)',
      scrollTrigger: { trigger: card.parentElement, start: 'top 86%' },
      onComplete: () => onLand(i),
    });
  });
}

/** Position without transforms, so cards that are still flying in do not count. */
function centerIn(element: HTMLElement, root: HTMLElement) {
  let x = element.offsetWidth / 2;
  let y = element.offsetHeight / 2;
  for (let node: HTMLElement | null = element; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

/** Eases by height instead of length, which keeps the needle level with the reader. */
function easeByHeight(route: ReturnType<typeof MotionPathPlugin.arrayToRawPath>, height: number) {
  const steps = 240;
  const depths: number[] = [];
  for (let i = 0; i <= steps; i++) {
    depths.push(Math.max(depths[i - 1] ?? 0, (MotionPathPlugin.getPositionOnPath(route, i / steps) as gsap.Point2D).y / height));
  }
  return (progress: number) => {
    if (progress >= 1) return 1;
    const next = depths.findIndex((depth) => depth > progress);
    if (next <= 0) return next < 0 ? 1 : 0;
    const share = (progress - depths[next - 1]) / (depths[next] - depths[next - 1]);
    return (next - 1 + share) / steps;
  };
}

/**
 * A route from card to card. Before it drops to the next row it leaves a card near
 * its right corner, which keeps it clear of the caption on the left.
 */
function routeThrough(cards: HTMLElement[], section: HTMLElement) {
  const centers = cards.map((card) => centerIn(card, section));
  return centers.flatMap((center, i) => {
    const { offsetWidth, offsetHeight } = cards[i];
    const next = centers[i + 1];
    const bottom = center.y + offsetHeight / 2;
    if (next && next.y < bottom) return [center];
    const x = center.x + offsetWidth * 0.42;
    if (offsetWidth > NARROW_CARD) return [center, { x, y: bottom + 45 }];
    // The caption fills most of a narrow card, so go straight down beside it.
    const caption = cards[i].nextElementSibling as HTMLElement;
    return [center, { x, y: bottom + 12 }, { x, y: bottom + 16 + caption.offsetHeight }];
  });
}

/** Sews one thread through the section, passing under every card. */
function sewThread(section: HTMLElement, cards: HTMLElement[]) {
  const path = section.querySelector<SVGPathElement>('[data-thread]');
  const needle = section.querySelector<SVGGElement>('[data-needle]');
  if (!path || !needle) return;

  const { offsetWidth: width, offsetHeight: height } = section;
  const points = [
    { x: width + 40, y: height * 0.03 },
    ...routeThrough(cards, section),
    { x: width * 0.72, y: height + 100 },
  ];
  const route = MotionPathPlugin.arrayToRawPath(points, { curviness: 1.25 });
  path.setAttribute('d', MotionPathPlugin.rawPathToString(route));

  gsap.set(needle, { svgOrigin: '0 0', scale: width > PHONE ? 1 : 0.6, autoAlpha: 1 });
  gsap
    .timeline({
      defaults: { duration: 1, ease: easeByHeight(route, height) },
      scrollTrigger: {
        trigger: section,
        start: `top ${NEEDLE_LINE * 100}%`,
        end: `bottom ${NEEDLE_LINE * 100}%`,
        scrub: SCRUB,
      },
    })
    .fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%' }, 0)
    .to(needle, { motionPath: { path, autoRotate: true }, immediateRender: true }, 0);
}

/** All motion of the ideas section. Without it the section is simply a wall of cards. */
export function useIdeasMotion(root: RefObject<HTMLElement | null>, onLand: (index: number) => void) {
  useGSAP(
    () => {
      const section = root.current;
      const title = section?.querySelector<HTMLElement>('h2');
      if (!section || !title) return;
      const cards = gsap.utils.toArray<HTMLElement>('[data-card]');
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        revealTitle(title);
        dealCards(cards, onLand);

        // The thread follows the layout, so it is laid out again when that changes.
        // It takes a while to work out, so that is done in a quiet moment soon after the start, or at the latest when the section comes near.
        let thread: gsap.Context | null = null;
        let size = `${section.offsetWidth}x${section.offsetHeight}`;
        const relay = gsap.delayedCall(0.2, () => {
          thread?.revert();
          thread = gsap.context(() => sewThread(section, cards));
          ScrollTrigger.refresh();
        });
        relay.pause();
        const observer = new ResizeObserver(() => {
          const next = `${section.offsetWidth}x${section.offsetHeight}`;
          if (next === size) return;
          size = next;
          if (thread) relay.restart(true);
        });
        observer.observe(section);
        const lay = () => {
          near.disconnect();
          thread ??= gsap.context(() => sewThread(section, cards));
        };
        const near = new IntersectionObserver(([entry]) => entry.isIntersecting && lay(), { rootMargin: '100%' });
        near.observe(section);
        // Safari has no idle callback, and waits for the section.
        const quiet = window.requestIdleCallback?.(lay, { timeout: 2000 });
        return () => {
          observer.disconnect();
          near.disconnect();
          if (quiet) window.cancelIdleCallback(quiet);
          relay.kill();
          thread?.revert();
          // Motion was turned off halfway, so nothing is left to wait for.
          if (!canAnimate()) cards.forEach((_, i) => onLand(i));
        };
      });
      mm.add(`${MOTION_OK} and (hover: hover)`, () => tiltOnHover(cards));
    },
    { scope: root },
  );
}
