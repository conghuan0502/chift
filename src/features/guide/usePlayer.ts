'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDesign } from '@/features/design/store';
import { runAt } from '@/features/stitch/sequence';
import type { Chart } from '@/features/stitch/useChart';
import { canAnimate, gsap } from '@/lib/gsap';

/** Half stitches per second. */
export const SPEEDS = { slow: 1.6, normal: 5, fast: 24 };
export type Speed = keyof typeof SPEEDS;

export interface Player {
  /** Half stitches sewn so far. */
  count: number;
  total: number;
  playing: boolean;
  speed: Speed;
  setSpeed: (speed: Speed) => void;
  toggle: () => void;
  goToRun: (index: number) => void;
  /** Goes to a number of half stitches at once. */
  goTo: (count: number) => void;
  /** Sews or takes back this many half stitches, with the needle showing the way. */
  step: (moves: number) => void;
}

/**
 * Plays the sewing order of one pattern and remembers how far it got.
 * `onFrame` gets the exact position, whole half stitches plus a fraction.
 */
export function usePlayer(patternId: string, chart: Chart, onFrame: (position: number) => void): Player {
  const total = chart.paths.total;
  const [count, setCount] = useState(() => Math.min(total, useDesign.getState().sewn[patternId] ?? 0));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const head = useRef({ position: count });
  const frame = useRef(onFrame);
  /** A step that is still being shown, and where it ends. */
  const stepping = useRef<{ tween: gsap.core.Tween; target: number } | null>(null);

  useEffect(() => {
    frame.current = onFrame;
  }, [onFrame]);

  const save = useCallback(() => {
    const sewn = Math.floor(head.current.position);
    if ((useDesign.getState().sewn[patternId] ?? 0) !== sewn) useDesign.getState().setSewn(patternId, sewn);
  }, [patternId]);

  useEffect(() => {
    if (!playing) return;
    const at = head.current;
    const tween = gsap.to(at, {
      position: total,
      duration: (total - at.position) / SPEEDS[speed],
      ease: 'none',
      onUpdate: () => {
        setCount(Math.floor(at.position));
        frame.current(at.position);
      },
      onComplete: () => setPlaying(false),
    });
    return () => {
      tween.kill();
      save();
    };
  }, [playing, speed, total, save]);

  useEffect(() => {
    if (count >= total) useDesign.getState().setMade(patternId, true);
  }, [count, total, patternId]);

  // Paper stitchers put the laptop down, so progress is kept when the page is left.
  useEffect(() => {
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, [save]);

  const stopStep = () => {
    stepping.current?.tween.kill();
    stepping.current = null;
  };
  useEffect(() => stopStep, []);

  const show = (position: number) => {
    stopStep();
    head.current.position = position;
    setCount(position);
    frame.current(position);
  };

  const seek = (position: number) => {
    show(position);
    save();
    // Whoever goes back has something left to do here.
    if (position < total) useDesign.getState().setMade(patternId, false);
  };

  return {
    count,
    total,
    playing,
    speed,
    setSpeed,
    step: (moves) => {
      const at = head.current;
      // Pressed again before the needle arrived, it goes on from where it was heading.
      const from = stepping.current?.target ?? (moves > 0 ? Math.floor(at.position) : Math.ceil(at.position));
      const target = Math.min(total, Math.max(0, from + moves));
      stopStep();
      setPlaying(false);
      if (!canAnimate()) {
        seek(target);
        return;
      }
      const tween = gsap.to(at, {
        position: target,
        duration: 0.45,
        ease: 'power1.inOut',
        overwrite: true,
        onUpdate: () => {
          setCount(Math.floor(at.position));
          frame.current(at.position);
        },
        onComplete: () => seek(target),
      });
      stepping.current = { tween, target };
    },
    toggle: () => {
      stopStep();
      // Watching it again does not undo the sewing.
      if (!playing && head.current.position >= total) show(0);
      setPlaying(!playing);
    },
    goToRun: (index) => {
      setPlaying(false);
      const { runs } = chart.sequence;
      seek(index >= runs.length ? total : runs[Math.max(0, index)].start);
    },
    goTo: (position) => {
      setPlaying(false);
      seek(position);
    },
  };
}

export const currentRun = (chart: Chart, count: number) => runAt(chart.sequence, Math.min(count, chart.paths.total - 1));
