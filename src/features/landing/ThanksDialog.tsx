'use client';

import { useTranslations } from 'next-intl';
import { type RefObject, useRef } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { threadOf } from '@/features/stitch/threads';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import '@/lib/gsapPlugins/physics2d';
import { SplitText } from '@/lib/gsapPlugins/splitText';
import { StitchedEdge } from './StitchedEdge';
import { ThanksCount } from './ThanksCount';
import styles from './ThanksDialog.module.css';
import { useThanks } from './useThanks';

const THREADS = ['3865', '3078', '3326', '3325', '444'] as const;
const CROSSES = 32;

interface ThanksDialogProps {
  /** What the window grows out of, and drops back into. */
  origin: RefObject<HTMLElement | null>;
  onClose: () => void;
}

/** How far the middle of one thing is from the middle of another. */
function offset(box: Element, other: Element) {
  const a = box.getBoundingClientRect();
  const b = other.getBoundingClientRect();
  return { x: b.x + b.width / 2 - a.x - a.width / 2, y: b.y + b.height / 2 - a.y - a.height / 2 };
}

/** Asks for a thank you in place of money, and shows how many people gave one. */
export function ThanksDialog({ origin, onClose }: ThanksDialogProps) {
  const t = useTranslations();
  const { thanks, failed, send } = useThanks();
  const dialog = useRef<HTMLDialogElement>(null);
  const leaving = useRef(false);
  const thanked = thanks?.thanked ?? false;

  const open = (box: HTMLDialogElement) => {
    if (!origin.current) return;
    gsap.from(box, { ...offset(box, origin.current), scale: 0.12, rotation: -10, opacity: 0, duration: 0.6, ease: 'back.out(1.3)' });
  };

  const { contextSafe } = useGSAP(
    () => {
      if (!canAnimate()) return;
      const title = SplitText.create('h2', { type: 'words,chars' });
      const text = SplitText.create('[data-text]', { type: 'words' });
      gsap
        .timeline({ delay: 0.25 })
        .fromTo('[data-edge]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power1.inOut' })
        .from(title.chars, { y: 22, rotation: 'random(-25, 25)', opacity: 0, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.03 }, 0.1)
        .from(text.words, { y: 10, opacity: 0, duration: 0.4, stagger: 0.022 }, 0.4)
        .from('[data-press]', { scale: 0.5, opacity: 0, duration: 0.7, ease: 'back.out(2.4)' }, 0.95)
        .from('[data-late]', { y: 12, opacity: 0, duration: 0.5, stagger: 0.1 }, 1.1)
        // A small nudge towards the one thing to do here.
        .to('[data-press]', { keyframes: { rotation: [0, -4, 4, -3, 2, 0] }, duration: 0.6, ease: 'power1.inOut' }, 1.9);
    },
    { scope: dialog },
  );

  const celebrate = contextSafe(() => {
    if (!dialog.current || !canAnimate()) return;
    const { distribute, random } = gsap.utils;
    gsap
      .timeline()
      .fromTo('[data-press]', { scale: 0.86, opacity: 1, rotation: 0 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.35)', overwrite: true })
      .set('[data-cross]', { x: 0, y: 0, rotation: 0, autoAlpha: 1 }, 0)
      .to(
        '[data-cross]',
        {
          duration: 1.1,
          ease: 'none',
          rotation: 'random(-360, 360)',
          physics2D: { velocity: () => random(110, 210), angle: distribute({ base: -165, amount: 150 }), gravity: 340 },
        },
        0,
      )
      .to('[data-cross]', { autoAlpha: 0, duration: 0.35 }, 0.75)
      .fromTo('[data-count]', { scale: 1.35 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1.1, 0.4)' }, 0.1);
  });

  const press = async () => {
    if (await send()) celebrate();
  };

  const leave = contextSafe(() => {
    const box = dialog.current;
    if (!box || leaving.current) return;
    if (!origin.current || !canAnimate()) {
      box.close();
      return;
    }
    leaving.current = true;
    const { x, y } = offset(box, origin.current);
    gsap.to(box, {
      x: Number(gsap.getProperty(box, 'x')) + x,
      y: Number(gsap.getProperty(box, 'y')) + y,
      scale: 0.12,
      rotation: 10,
      opacity: 0.2,
      duration: 0.4,
      ease: 'power2.in',
      overwrite: true,
      onComplete: () => box.close(),
    });
  });

  return (
    <Dialog ref={dialog} title={t('maker.askTitle')} className={styles.popup} onOpen={open} onLeave={leave} onClose={onClose}>
      <StitchedEdge radius={14} className={styles.edge} />
      <p data-text className={styles.message}>
        {t('maker.askText')}
      </p>
      <div className={styles.press}>
        <svg className={styles.crosses} viewBox="0 0 10 10" strokeWidth="3" strokeLinecap="round" aria-hidden>
          {Array.from({ length: CROSSES }, (_, i) => (
            <path key={i} data-cross visibility="hidden" d="M-4 4l8-8M4 4l-8-8" stroke={threadOf(THREADS[i % THREADS.length]).hex} />
          ))}
        </svg>
        {/* Stays focusable once pressed, so the keyboard does not lose its place. */}
        <Button data-press look="light" className={styles.thank} aria-disabled={thanked} onClick={press}>
          {t(thanked ? 'maker.thanked' : 'maker.thank')}
        </Button>
      </div>
      <div data-late className={styles.count} role="status">
        {thanks && (thanks.count > 0 ? <ThanksCount count={thanks.count} /> : <p>{t('maker.first')}</p>)}
        {failed && <p className={styles.problem}>{t('maker.failed')}</p>}
      </div>
      <div data-late>
        <Button look="plain" className={styles.close} onClick={leave}>
          {t('common.close')}
        </Button>
      </div>
    </Dialog>
  );
}
