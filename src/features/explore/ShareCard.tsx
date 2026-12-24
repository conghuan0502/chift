'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/Button';
import { openWindow } from '@/components/windowMotion';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { Flip } from '@/lib/gsapPlugins/flip';
import { HEART_BOX, HEART_LEGS } from './heart';
import styles from './ShareCard.module.css';
import { ShareDialog } from './ShareDialog';

/** How far the card sticks out of the pocket. */
const PEEK = -13;

/** A pocket with a card in it. The card comes up to be looked at, and unfolds into the form. */
export function ShareCard() {
  const t = useTranslations('explore');
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const lift = useRef<gsap.core.Timeline>(null);
  const flight = useRef<gsap.core.Timeline>(null);
  const wanted = useRef(false);

  const { contextSafe } = useGSAP(
    () => {
      if (!canAnimate()) return;
      lift.current = gsap
        .timeline({ paused: true })
        .fromTo(card.current, { y: 0, rotation: -5 }, { y: -25, rotation: 5, duration: 0.5, ease: 'back.out(1.8)' })
        .fromTo('[data-leg]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.07, stagger: 0.011, ease: 'none' }, 0.12);
      // Shows once what is in there, after the cards on the canvas have been dealt.
      gsap
        .timeline({ delay: 1.7 })
        .fromTo(slot.current, { y: 0 }, { y: PEEK, duration: 0.5, ease: 'back.out(2)' })
        .add(() => void lift.current?.timeScale(1).play())
        .add(() => settle(), '+=2');
    },
    { scope: root },
  );

  const settle = () => {
    if (wanted.current) lift.current?.timeScale(1).play();
    else lift.current?.timeScale(1.8).reverse();
  };
  const want = (value: boolean) => {
    wanted.current = value;
    settle();
  };

  const open = contextSafe(() => {
    const box = dialog.current;
    if (!box || box.open) return;
    const from = Flip.getState(card.current);
    openWindow(box, { from: slot.current, enter: () => unfold(box, from) });
  });

  const unfold = contextSafe((box: HTMLDialogElement, from: Flip.FlipState) => {
    gsap.set(slot.current, { autoAlpha: 0 });
    flight.current = gsap
      .timeline({ onComplete: land })
      .add(Flip.from(from, { targets: box, duration: 0.6, ease: 'power3.inOut', scale: true }), 0)
      .fromTo(box, { backgroundColor: '#f4bccb' }, { backgroundColor: '#ffffff', duration: 0.35, ease: 'none' }, 0.2)
      .fromTo(box.firstElementChild, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, 0.35);
  });

  /** Leaves the window to its stylesheet again, also when it was closed halfway. */
  const land = () => {
    flight.current?.kill();
    const box = dialog.current;
    if (box) gsap.set([box, box.firstElementChild], { clearProps: 'all' });
  };

  const onClosed = contextSafe(() => {
    land();
    if (!canAnimate()) return;
    // The browser has given the focus back by now.
    wanted.current = Boolean(root.current?.matches(':hover, :has(:focus-visible)'));
    lift.current?.pause(0);
    // Dropped back into the pocket.
    gsap.killTweensOf(slot.current);
    gsap
      .timeline()
      .set(slot.current, { autoAlpha: 1 })
      .fromTo(slot.current, { y: -110 }, { y: PEEK, duration: 0.8, ease: 'bounce.out' })
      .fromTo(slot.current, { rotation: 16 }, { rotation: 0, duration: 0.6, ease: 'power2.out' }, '<')
      .add(() => settle());
  });

  return (
    <>
      <div ref={root} className={styles.share} onPointerEnter={() => want(true)} onPointerLeave={() => want(false)}>
        <span ref={slot} className={styles.slot} aria-hidden onClick={open}>
          <span ref={card} data-flip-id="share-card" className={styles.card}>
            <svg viewBox={HEART_BOX}>
              {HEART_LEGS.map((d) => (
                <path key={d} data-leg d={d} />
              ))}
            </svg>
          </span>
        </span>
        <Button
          look="solid"
          className={styles.pocket}
          aria-haspopup="dialog"
          onClick={open}
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && want(true)}
          onBlur={() => want(false)}
        >
          {t('share')}
        </Button>
      </div>
      <ShareDialog ref={dialog} onClosed={onClosed} />
    </>
  );
}
