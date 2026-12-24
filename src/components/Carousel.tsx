'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import '@/lib/gsapPlugins/scrollTo';
import { IconButton } from './Button';
import styles from './Carousel.module.css';
import { BackIcon, ForwardIcon } from './icons';

interface CarouselProps {
  /** The list, for motion of its own. */
  ref?: Ref<HTMLUListElement>;
  heading: ReactNode;
  text?: string;
  /** List items. */
  children: ReactNode;
}

/** A row that scrolls sideways by touch, wheel and keyboard, with buttons that turn it a page at a time. */
export function Carousel({ ref, heading, text, children }: CarouselProps) {
  const t = useTranslations('carousel');
  const list = useRef<HTMLUListElement>(null);
  useImperativeHandle(ref, () => list.current!);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const row = list.current!;
    const look = () => {
      const start = row.scrollLeft <= 2;
      const end = row.scrollLeft >= row.scrollWidth - row.clientWidth - 2;
      setEdges((before) => (before.start === start && before.end === end ? before : { start, end }));
    };
    const observer = new ResizeObserver(look);
    observer.observe(row);
    row.addEventListener('scroll', look, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', look);
    };
  }, []);

  /** Where the row is on its way to. The next press goes on from there. */
  const aim = useRef<number | null>(null);
  const { contextSafe } = useGSAP({ scope: list });
  const turn = contextSafe((direction: 1 | -1) => {
    const row = list.current!;
    const { clamp, snap } = gsap.utils;
    const items = [...row.children] as HTMLElement[];
    const starts = items.map((item) => item.offsetLeft - items[0].offsetLeft);
    // The last one in view comes along, so it is clear where the row went on.
    const page = row.clientWidth - (items[0]?.offsetWidth ?? 0) / 2;
    const x = clamp(0, row.scrollWidth - row.clientWidth, snap(starts, (aim.current ?? row.scrollLeft) + direction * page));
    if (!canAnimate()) {
      row.scrollLeft = x;
      return;
    }
    // Snapping would pull against the tween. It takes over again where the tween ends.
    const settle = () => {
      aim.current = null;
      row.style.removeProperty('scroll-snap-type');
    };
    gsap.killTweensOf(row);
    aim.current = x;
    row.style.scrollSnapType = 'none';
    gsap.to(row, { scrollTo: { x, autoKill: true, onAutoKill: settle }, duration: 0.6, onComplete: settle });
  });

  return (
    <section className={styles.carousel}>
      <div className={styles.head}>
        {heading}
        <div className={styles.turns}>
          {/* Not disabled at the ends, so the keyboard keeps its place. */}
          <IconButton look="plain" label={t('previous')} aria-disabled={edges.start || undefined} onClick={() => !edges.start && turn(-1)}>
            <BackIcon />
          </IconButton>
          <IconButton look="plain" label={t('next')} aria-disabled={edges.end || undefined} onClick={() => !edges.end && turn(1)}>
            <ForwardIcon />
          </IconButton>
        </div>
      </div>
      {text && <p className={styles.text}>{text}</p>}
      <ul ref={list} className={styles.list}>
        {children}
      </ul>
    </section>
  );
}
