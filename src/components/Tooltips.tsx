'use client';

import { useRef } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { placeTip, type Side } from './tooltipPlace';
import styles from './Tooltips.module.css';

/** Milliseconds of rest before the first one. */
const REST = 400;
/** Someone who just read one is looking for a button, so the next comes at once. */
const WARM = 350;

/**
 * One tooltip for the whole page. Anything with data-tip gets it, on hover and on keyboard focus.
 * It repeats the name of a button for people who see only its icon, so screen readers do not need it.
 */
export function Tooltips() {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const keys = useRef<HTMLElement>(null);

  useGSAP((_, contextSafe) => {
    const tip = box.current;
    if (!tip?.showPopover || !contextSafe) return;
    let target: HTMLElement | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closedAt = -Infinity;
    let last = { x: 0, y: 0 };

    const isOpen = () => tip.matches(':popover-open');
    const tipOf = ({ target: at }: Event) => (at instanceof Element ? at.closest<HTMLElement>('[data-tip]') : null);

    const close = () => {
      clearTimeout(timer);
      if (!isOpen()) return;
      tip.hidePopover();
      closedAt = performance.now();
    };

    const show = contextSafe((anchor: HTMLElement) => {
      if (!anchor.isConnected || !anchor.dataset.tip) return;
      const isWarm = performance.now() - closedAt < WARM;
      text.current!.textContent = anchor.dataset.tip;
      keys.current!.textContent = anchor.dataset.tipKeys ?? '';
      gsap.killTweensOf(tip);
      gsap.set(tip, { clearProps: 'all' });
      // Opened anew each time, which puts it above a dialog that came later.
      tip.showPopover();
      const size = { width: tip.offsetWidth, height: tip.offsetHeight };
      const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
      const { x, y, side } = placeTip(anchor.getBoundingClientRect(), size, view, (anchor.dataset.tipSide as Side) ?? 'bottom');
      gsap.set(tip, { x, y });
      if (canAnimate()) {
        // Along a row of buttons it glides from one to the next.
        if (isWarm) gsap.from(tip, { ...last, duration: 0.22 });
        else {
          const away = side === 'top' || side === 'left' ? 5 : -5;
          gsap.from(tip, { [side === 'top' || side === 'bottom' ? 'y' : 'x']: `+=${away}`, autoAlpha: 0, duration: 0.2 });
        }
      }
      last = { x, y };
    });

    const onOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const next = tipOf(event);
      if (next === target) return;
      close();
      target = next;
      if (next) timer = setTimeout(() => show(next), performance.now() - closedAt < WARM ? 0 : REST);
    };
    const onFocus = (event: FocusEvent) => {
      const next = tipOf(event);
      if (!next || !(event.target as Element).matches(':focus-visible')) return;
      close();
      target = next;
      show(next);
    };
    const leave = () => {
      close();
      target = null;
    };

    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true, passive: true };
    document.addEventListener('pointerover', onOver, options);
    document.documentElement.addEventListener('pointerleave', leave, { signal: listeners.signal });
    document.addEventListener('focusin', onFocus, options);
    document.addEventListener('focusout', (event) => target?.contains(event.target as Node) && leave(), options);
    document.addEventListener('keydown', (event) => event.key === 'Escape' && close(), options);
    // Once a button is used, its name is in the way.
    for (const used of ['pointerdown', 'click', 'scroll']) document.addEventListener(used, close, options);
    return () => {
      close();
      listeners.abort();
    };
  });

  return (
    <div ref={box} popover="manual" className={styles.tip} aria-hidden>
      <span ref={text} />
      <kbd ref={keys} />
    </div>
  );
}
