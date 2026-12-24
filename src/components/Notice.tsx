'use client';

import { type RefObject, useEffect, useRef } from 'react';
import { create } from 'zustand';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { Button } from './Button';
import styles from './Notice.module.css';

export interface NoticeMessage {
  text: string;
  /** One thing to do about it, such as taking it back. */
  action?: { label: string; onAct: () => void };
}

/** Seconds a message stays. Longer when there is something to press. */
const STAYS = { text: 4, action: 9 };

const useNotice = create<{ notice: NoticeMessage | null }>(() => ({ notice: null }));

/** Says what just happened. A new message takes the place of the one before. */
export const say = (notice: NoticeMessage) => useNotice.setState({ notice: { ...notice } });

export const dismiss = () => useNotice.setState({ notice: null });

/** True while a message offers something to press. */
export const hasOffer = () => Boolean(useNotice.getState().notice?.action);

/**
 * Shows the latest message over the bottom of the page. It waits while someone points at it or is in it.
 * It stays in the page while it is empty, so screen readers hear each message.
 */
export function Notice({ className }: { className?: string }) {
  const notice = useNotice((s) => s.notice);
  const box = useRef<HTMLDivElement>(null);
  const line: RefObject<HTMLSpanElement | null> = useRef(null);
  const wait = useRef<gsap.core.Tween | null>(null);

  useGSAP(
    () => {
      if (!notice) return;
      const leave = () => {
        if (!canAnimate()) dismiss();
        else gsap.to(box.current, { y: 10, autoAlpha: 0, duration: 0.22, ease: 'power2.in', onComplete: dismiss });
      };
      if (canAnimate()) gsap.from(box.current, { y: 16, autoAlpha: 0, duration: 0.35, ease: 'back.out(1.5)', clearProps: 'all' });
      // The line runs out as time does, and is the clock at the same time.
      wait.current = gsap.fromTo(
        line.current,
        { scaleX: 1 },
        { scaleX: 0, duration: notice.action ? STAYS.action : STAYS.text, ease: 'none', onComplete: leave },
      );
    },
    { dependencies: [notice], revertOnUpdate: true },
  );

  // A message is about the page it was said on.
  useEffect(() => dismiss, []);

  const hold = () => wait.current?.pause();
  const go = () => wait.current?.resume();

  return (
    <div
      ref={box}
      className={[styles.notice, className].filter(Boolean).join(' ')}
      data-shown={notice ? '' : undefined}
      onPointerEnter={hold}
      onPointerLeave={go}
      onFocus={hold}
      onBlur={go}
    >
      <p role="status">{notice?.text}</p>
      {notice?.action && (
        <Button
          look="plain"
          className={styles.action}
          onClick={() => {
            const { onAct } = notice.action!;
            dismiss();
            onAct();
          }}
        >
          {notice.action.label}
        </Button>
      )}
      <span ref={line} className={styles.line} aria-hidden />
    </div>
  );
}
