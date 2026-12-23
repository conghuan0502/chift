'use client';

import type { RefObject } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import '@/lib/gsapPlugins/scrollTrigger';
import { SplitText } from '@/lib/gsapPlugins/splitText';

const TILT = 5;

/** The card lands and is sewn around, leans towards the pointer, and its link and button answer to being touched. */
export function useMakerMotion(section: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const root = section.current;
      if (!root || !canAnimate()) return;
      const find = <T extends Element>(name: string) => root.querySelector<T>(`[data-maker="${name}"]`)!;
      const card = find<HTMLElement>('card');
      const portrait = find<HTMLElement>('portrait');
      const button = find<HTMLElement>('button');
      const heart = find<SVGElement>('button-heart');
      const seam = card.querySelector<SVGRectElement>('[data-seam]')!;
      const needle = card.querySelector('[data-needle]')!;

      const link = find<HTMLElement>('threads');
      const thread = find<SVGPathElement>('thread');
      // The link has its own label, so the letters can be split without being read out one by one.
      const letters = SplitText.create(find('name'), { type: 'chars', smartWrap: true, tag: 'span', aria: 'none' }).chars;
      gsap.set(letters, { display: 'inline-block' });

      const sewn = { part: 0 };
      // Measured as it goes, so the needle stays on the seam when the window changes size.
      const follow = () => {
        const at = seam.getTotalLength() * sewn.part;
        const from = seam.getPointAtLength(Math.max(0, at - 1));
        const to = seam.getPointAtLength(Math.max(1, at));
        const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI - 90;
        // Set as an attribute, so it turns around its point and not around its middle.
        needle.setAttribute('transform', `translate(${to.x} ${to.y}) rotate(${angle})`);
      };

      gsap
        .timeline({ scrollTrigger: { trigger: root, start: 'top 74%' } })
        .from(card, { y: 80, rotation: -5, opacity: 0, duration: 0.8, ease: 'back.out(1.5)' })
        .from('[data-maker="picture"]', { scale: 0.3, rotation: -40, opacity: 0, duration: 0.7, ease: 'back.out(1.7)' }, 0.3)
        .from('[data-maker="text"] > *', { y: 26, opacity: 0, stagger: 0.1 }, 0.45)
        .from(button, { y: 26, opacity: 0, duration: 0.6, ease: 'back.out(2)' }, 0.65)
        .from(thread, { drawSVG: '0%', duration: 0.9, ease: 'power2.inOut' }, 0.95)
        .set(needle, { visibility: 'visible' }, 0.5)
        .fromTo(card.querySelector('[data-edge]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.9, ease: 'power1.inOut' }, 0.5)
        .to(sewn, { part: 1, duration: 1.9, ease: 'power1.inOut', onUpdate: follow }, 0.5)
        .to(needle, { autoAlpha: 0, duration: 0.25 })
        .to(heart, { scale: 1.35, duration: 0.15, ease: 'power2.out', yoyo: true, repeat: 3, transformOrigin: '50% 50%' }, '<');

      gsap.set(card, { transformPerspective: 900 });
      const leanX = gsap.quickTo(card, 'rotationX', { duration: 0.5 });
      const leanY = gsap.quickTo(card, 'rotationY', { duration: 0.5 });
      const shiftX = gsap.quickTo(portrait, 'x', { duration: 0.6 });
      const shiftY = gsap.quickTo(portrait, 'y', { duration: 0.6 });
      const toUnit = gsap.utils.clamp(-0.5, 0.5);
      const lean = (x: number, y: number) => {
        leanX(-y * TILT);
        leanY(x * TILT);
        shiftX(x * 12);
        shiftY(y * 12);
      };
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        const box = root.getBoundingClientRect();
        lean(toUnit((event.clientX - box.left) / box.width - 0.5), toUnit((event.clientY - box.top) / box.height - 0.5));
      };
      const onLeave = () => lean(0, 0);

      const hover = gsap
        .timeline({ paused: true })
        .fromTo(button.querySelector('[data-edge]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: 'power1.inOut' })
        .to(heart, { rotation: -14, duration: 0.3, ease: 'back.out(3)', transformOrigin: '50% 50%' }, 0);
      // A wave runs through the name while the thread is pulled through again.
      const wave = gsap
        .timeline({ paused: true })
        .to(letters, { keyframes: { y: [0, -7, 0] }, duration: 0.45, ease: 'sine.inOut', stagger: 0.028 })
        .fromTo(thread, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.7, ease: 'power2.inOut', immediateRender: false }, 0);
      const ripple = () => {
        if (!wave.isActive()) wave.restart();
      };

      const show = () => void hover.play();
      const hide = () => {
        if (!button.matches(':focus-visible')) hover.reverse();
      };
      const onBlur = () => void hover.reverse();
      const press = () => void gsap.to(button, { scale: 0.93, duration: 0.12, overwrite: 'auto' });
      const release = () => void gsap.to(button, { scale: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.4)', overwrite: 'auto' });

      const listeners = new AbortController();
      const { signal } = listeners;
      card.addEventListener('pointermove', onMove, { signal });
      card.addEventListener('pointerleave', onLeave, { signal });
      link.addEventListener('pointerenter', ripple, { signal });
      link.addEventListener('focus', ripple, { signal });
      button.addEventListener('pointerenter', show, { signal });
      button.addEventListener('pointerleave', hide, { signal });
      button.addEventListener('focus', () => button.matches(':focus-visible') && show(), { signal });
      button.addEventListener('blur', onBlur, { signal });
      button.addEventListener('pointerdown', press, { signal });
      for (const end of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(end, release, { signal });
      return () => listeners.abort();
    },
    { scope: section },
  );
}
