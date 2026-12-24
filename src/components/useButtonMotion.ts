'use client';

import type { RefObject } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';

/** Pointing at a button sews its edge and tips its icon. Pressing it pushes it in, and it springs back. */
export function useButtonMotion(button: RefObject<HTMLElement | null>, disabled = false) {
  useGSAP(
    (_, contextSafe) => {
      const root = button.current;
      if (!root || !contextSafe || disabled || !canAnimate()) return;
      const edge = root.querySelector<SVGElement>('[data-edge]')!;
      // Looked up each time, because an icon can change while its button stays.
      const icons = () => gsap.utils.toArray<Element>(root.children).filter((child) => child instanceof SVGSVGElement && !child.contains(edge));

      const sew = contextSafe((sewn: boolean) => {
        gsap.to(edge, { strokeDashoffset: sewn ? 0 : 1, duration: 0.5, ease: 'power1.inOut', overwrite: 'auto' });
        const found = icons();
        if (found.length) {
          gsap.to(found, { rotation: sewn ? -14 : 0, duration: 0.3, ease: sewn ? 'back.out(3)' : 'power2.out', transformOrigin: '50% 50%', overwrite: 'auto' });
        }
      });
      const show = () => {
        if (root.getAttribute('aria-disabled') !== 'true') sew(true);
      };
      const hide = () => {
        if (!root.matches(':focus-visible')) sew(false);
      };
      const press = contextSafe(() => void gsap.to(root, { scale: 0.93, duration: 0.12, overwrite: 'auto' }));
      const release = contextSafe(() => {
        // Leaving a button that was not pressed has nothing to spring back from.
        if (gsap.getProperty(root, 'scale') !== 1 || gsap.isTweening(root)) {
          gsap.to(root, { scale: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.4)', overwrite: 'auto' });
        }
      });

      const listeners = new AbortController();
      const { signal } = listeners;
      root.addEventListener('pointerenter', show, { signal });
      root.addEventListener('pointerleave', hide, { signal });
      root.addEventListener('focus', () => root.matches(':focus-visible') && show(), { signal });
      root.addEventListener('blur', () => sew(false), { signal });
      root.addEventListener('pointerdown', press, { signal });
      for (const end of ['pointerup', 'pointerleave', 'pointercancel']) root.addEventListener(end, release, { signal });
      return () => listeners.abort();
    },
    // A button that is switched off goes back to rest at once.
    { dependencies: [disabled], revertOnUpdate: true },
  );
}
