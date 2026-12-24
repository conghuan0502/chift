'use client';

import { type ReactNode, useRef } from 'react';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';

/** The page itself. Everything in it marked with data-rise comes up a little as it is scrolled to, in every section the same. */
export function RiseOnScroll({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        // What people already see stays where it is.
        const waiting = gsap.utils.toArray<HTMLElement>('[data-rise]').filter((item) => item.getBoundingClientRect().top > window.innerHeight);
        if (!waiting.length) return;
        // Only see-through and not hidden, so the keyboard can still get there.
        gsap.set(waiting, { y: 36, opacity: 0 });
        ScrollTrigger.batch(waiting, {
          start: 'clamp(top 90%)',
          once: true,
          onEnter: (items) => {
            // After a jump down the page, what was skipped is simply there, so what is in view does not wait its turn.
            const inView = (item: Element) => item.getBoundingClientRect().bottom > 0;
            gsap.set(items.filter((item) => !inView(item)), { clearProps: 'transform,opacity' });
            gsap.to(items.filter(inView), { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' });
          },
        });
      });
    },
    { scope: root },
  );
  return <main ref={root}>{children}</main>;
}
