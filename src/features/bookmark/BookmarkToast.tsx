'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Tick } from '@/components/fields';
import { StitchedEdge } from '@/components/StitchedEdge';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './BookmarkToast.module.css';
import { isBookmarkKey, remember, type Way } from './reminder';
import { Ribbon } from './Ribbon';

/** Far enough up to be behind the header, with its shadow. */
const AWAY = -115;

/** Hangs from the header like a bookmark out of a book. It never takes the focus, and stays until it is closed. */
export function BookmarkToast({ way, onClose }: { way: Way; onClose: () => void }) {
  const t = useTranslations();
  const toast = useRef<HTMLDivElement>(null);
  const arrival = useRef<gsap.core.Timeline | null>(null);
  const isLeaving = useRef(false);
  const [never, setNever] = useState(false);

  const { contextSafe } = useGSAP(
    () => {
      if (!canAnimate()) return;
      const timeline = gsap
        .timeline()
        .from('[data-ribbon]', { yPercent: AWAY, duration: 0.55 }, 0)
        .from('[data-paper]', { yPercent: AWAY, duration: 0.75 }, 0.14)
        // It swings out where it hangs.
        .to('[data-ribbon]', { keyframes: { rotation: [0, 6, -4, 2.2, -1, 0] }, duration: 1.7, ease: 'sine.inOut', transformOrigin: '50% 0%' }, 0.3)
        .from('[data-line]', { y: 12, opacity: 0, duration: 0.5, stagger: 0.08 }, 0.42)
        .fromTo('[data-paper] > svg [data-edge]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power1.inOut' }, 0.5)
        .from('[data-leg]', { drawSVG: '0%', duration: 0.12, stagger: 0.014, ease: 'none' }, 0.8);
      arrival.current = timeline;
      // Shows the press twice: one key is held while the other goes down.
      const keys = gsap.utils.toArray<HTMLElement>('kbd', toast.current);
      if (keys.length < 2) return;
      const down = { y: 2, '--depth': '0px', duration: 0.12, ease: 'power2.out' };
      const up = { y: 0, '--depth': '2px', duration: 0.3, ease: 'back.out(3)' };
      timeline.add(gsap.timeline({ repeat: 1, repeatDelay: 0.5 }).to(keys[0], down).to(keys[1], down, 0.22).to(keys, up, 0.5), 1.7);
    },
    { scope: toast },
  );

  const leave = contextSafe(() => {
    if (isLeaving.current) return;
    isLeaving.current = true;
    if (!canAnimate()) {
      onClose();
      return;
    }
    arrival.current?.kill();
    gsap
      .timeline({ defaults: { yPercent: AWAY, ease: 'power2.in' }, onComplete: onClose })
      .to('[data-paper]', { duration: 0.34 }, 0)
      .to('[data-ribbon]', { duration: 0.3 }, 0.12);
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A window or the menu that lies over it is closed first.
      const isClosing = event.key === 'Escape' && !document.querySelector('dialog[open], header [aria-expanded="true"]');
      if (isClosing || isBookmarkKey(event, way)) leave();
    };
    // Before the menu hears the same key and is already closed.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [way, leave]);

  return (
    <div ref={toast} className={styles.toast}>
      <div data-paper className={styles.paper}>
        <StitchedEdge radius={9} className={styles.edge} />
        <h2 data-line>{t('bookmark.title')}</h2>
        <p data-line>{t.rich(`bookmark.${way}`, { key: (name) => <kbd>{name}</kbd> })}</p>
        <div data-line className={styles.actions}>
          <Tick
            checked={never}
            onChange={(checked) => {
              setNever(checked);
              remember({ stopped: checked });
            }}
          >
            {t('bookmark.never')}
          </Tick>
          <Button look="solid" onClick={leave}>
            {t('tour.gotIt')}
          </Button>
        </div>
      </div>
      <Ribbon className={styles.ribbon} />
    </div>
  );
}
