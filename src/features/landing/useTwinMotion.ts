'use client';

import type { RefObject } from 'react';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { SCRUB, ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';
import { SplitText } from '@/lib/gsapPlugins/splitText';
import { SEWING } from './heroPaint';
import { HERO_HEIGHT, HERO_WIDTH, JOINTS } from './heroPlaces';
import { HERO, type PartName } from './twinHeroes';
import { type Stance, type Thread, threadPath } from './twinThread';

/** Seconds a hero needs to notice what the other one does, and do the same. */
const ECHO = 0.16;
/** Seconds between two looks of the hero that is being sewn, the same as for other designs. */
const PACE = 1 / 30;
/** How far the arm hangs down before it points, in degrees. */
const HANGING = 86;

/** The parts of one hero. `side` is 1 for the one who points right and -1 for its twin, who does everything the other way around. */
function heroIn(root: Element, side: 1 | -1) {
  const part = (name: PartName) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const hero = { side, whole: root.querySelector<HTMLElement>('[data-hero]')!, arm: part('arm'), head: part('head') };
  /** A joint, seen from the box of what turns around it. */
  const around = ([x, y]: readonly [number, number], box: { x: number; y: number; width: number; height: number }) => {
    const across = (x - box.x) / box.width;
    return `${(side === 1 ? across : 1 - across) * 100}% ${((y - box.y) / box.height) * 100}%`;
  };
  gsap.set(hero.whole, { transformOrigin: around(JOINTS.feet, { x: 0, y: 0, width: HERO_WIDTH, height: HERO_HEIGHT }) });
  gsap.set(hero.arm, { transformOrigin: around(JOINTS.shoulder, HERO.arm.box) });
  gsap.set(hero.head, { transformOrigin: around(JOINTS.neck, HERO.head.box) });
  return hero;
}
type Hero = ReturnType<typeof heroIn>;

const stanceOf = ({ whole }: Hero): Stance => ({ rotation: Number(gsap.getProperty(whole, 'rotation')), yPercent: Number(gsap.getProperty(whole, 'yPercent')) });

/** Stitches up or down, for a part that is so many stitches high. In percent, so it fits every screen. */
const stitches = (steps: number[], height: number) => steps.map((step) => (step / height) * 100);

/** Leans in and jabs the finger at the other one, so hard that the head nods along. */
const accuse = ({ side, whole, arm, head }: Hero) =>
  gsap
    .timeline({ defaults: { ease: 'sine.inOut' } })
    .to(whole, { keyframes: { rotation: [0, -3 * side, 2 * side, 0] }, duration: 0.95 }, 0)
    .to(arm, { keyframes: { rotation: [0, -7 * side, 3 * side, -6 * side, 3 * side, 0] }, duration: 0.95 }, 0)
    .to(head, { keyframes: { yPercent: stitches([0, -1, 0.6, 0], HERO.head.box.height), rotation: [0, -5 * side, 6 * side, 0] }, duration: 0.7 }, 0.12);

/** The arm swings up from the hip, and the whole hero jumps at what it sees. */
const spot = ({ side, whole, arm, head }: Hero) =>
  gsap
    .timeline()
    .to(whole, { keyframes: { yPercent: stitches([0, -4.2, 0], HERO_HEIGHT) }, duration: 0.4, ease: 'sine.inOut' }, 0)
    .to(head, { keyframes: { yPercent: stitches([0, -1.2, 0], HERO.head.box.height), rotation: [0, -7 * side, 0] }, duration: 0.55, ease: 'sine.inOut' }, 0.06)
    .to(arm, { rotation: 0, duration: 0.6, ease: 'back.out(2.2)' }, 0.04);

/**
 * The card lands, the street rolls down like a backdrop in a theatre and one hero is sewn. Its twin unfolds from behind it like a paper doll,
 * a thread is thrown through both needles, they notice each other, and both point. After that, whoever is touched starts the argument again.
 */
export function useTwinMotion(section: RefObject<HTMLElement | null>, sew: (seconds: number) => void) {
  useGSAP(
    () => {
      const root = section.current;
      if (!root || !canAnimate()) return;
      const find = <T extends Element>(name: string) => root.querySelector<T>(`[data-twin="${name}"]`)!;
      const card = find<HTMLElement>('card');
      const link = find<HTMLElement>('link');
      // Not the one of the button, which is only sewn for a pointer.
      const edge = card.querySelector<SVGElement>(':scope > svg [data-edge]')!;
      const fold = find<HTMLElement>('second');
      const first = heroIn(find('first'), 1);
      const second = heroIn(fold, -1);
      const { words } = SplitText.create(find('title'), { type: 'words' });

      // Its ends are in the needles, so it follows whatever the heroes do.
      const strands = root.querySelectorAll('[data-thread]');
      const thread: Thread = { pulled: 0, slack: 0, sway: 0 };
      const hang = () => {
        const path = threadPath(stanceOf(first), stanceOf(second), thread);
        for (const strand of strands) strand.setAttribute('d', path);
      };
      hang();

      const argue = (starts: Hero, answers: Hero) =>
        gsap
          .timeline({ paused: true, onUpdate: hang })
          .add(accuse(starts), 0)
          .add(accuse(answers), ECHO)
          .to(thread, { keyframes: { sway: [0, 5, -4, 2.4, -1.2, 0].map((step) => step * starts.side) }, duration: 1.7, ease: 'sine.inOut' }, 0.1);
      const firstStarts = argue(first, second);
      const secondStarts = argue(second, first);

      gsap.set(first.arm, { rotation: HANGING });
      gsap.set(second.arm, { rotation: -HANGING });
      // Turned over at the fold, it lies exactly behind the first one.
      gsap.set(fold, { transformOrigin: '0% 0%', scaleX: -1, autoAlpha: 0 });

      // Layers of their own until everything is in place. Without them the edge paints the whole page again for every bit that is sewn.
      const layers = [card, edge.ownerSVGElement!];
      gsap.set(layers, { willChange: 'transform' });

      const sewn = { seconds: 0 };
      let next = 0;
      const sewMore = () => {
        const { time } = gsap.ticker;
        if (time < next && sewn.seconds < SEWING) return;
        next = time + PACE;
        sew(sewn.seconds);
      };
      const entrance = gsap
        .timeline({ scrollTrigger: { trigger: root, start: 'top 62%' }, onUpdate: () => void (thread.pulled && hang()), onComplete: () => void (view.isActive && firstStarts.restart()) })
        // Leans the other way than the card of the maker.
        .from(card, { y: 80, rotation: 2, opacity: 0, duration: 0.8, ease: 'back.out(1.5)' })
        .fromTo(find('street'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut' }, 0.1)
        .from(words, { y: 44, rotation: 7, opacity: 0, duration: 0.7, stagger: 0.09, ease: 'back.out(1.8)' }, 0.15)
        .from([find('lead'), find('maker'), link], { y: 26, opacity: 0, stagger: 0.08 }, 0.3)
        // Not rounded to whole pixels, or all of it would show up at once half way.
        .fromTo(edge, { strokeDashoffset: 1 }, { strokeDashoffset: 0, autoRound: false, duration: 1.6, ease: 'power1.inOut' }, 0.4)
        .to(sewn, { seconds: SEWING, duration: SEWING, ease: 'none', onUpdate: sewMore }, 0.55)
        .from(root.querySelectorAll('[data-shadow]'), { scaleX: 0, opacity: 0, duration: 0.5, stagger: 0.75, transformOrigin: '50% 50%' }, 1.1)
        .addLabel('unfold', 1.85)
        .set(fold, { autoAlpha: 1 }, 'unfold')
        .to(fold, { scaleX: 1, duration: 0.8, ease: 'back.out(1.2)' }, 'unfold')
        .to(fold, { keyframes: { skewY: [0, -5, 0] }, duration: 0.6, ease: 'sine.inOut' }, 'unfold')
        .addLabel('spot', 'unfold+=0.95')
        // Thrown from one needle to the other. The tug when it arrives is what makes them look up.
        .to(thread, { pulled: 1, duration: 0.45, ease: 'power2.out' }, 'spot-=0.4')
        .to(thread, { slack: 1, duration: 1.1, ease: 'elastic.out(1, 0.35)' }, 'spot')
        .add(spot(first), 'spot')
        .add(spot(second), `spot+=${ECHO}`)
        .set(layers, { clearProps: 'willChange' });

      // Finished at once when it leaves the screen, so it does not slow down what comes after it.
      const view = ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: ({ isActive }) => {
          if (isActive) return;
          for (const running of [entrance, firstStarts, secondStarts]) if (running.isActive()) running.progress(1);
        },
      });

      // The street is larger than its frame, and stays behind the heroes a little.
      gsap.fromTo(find('picture'), { yPercent: -2, scale: 1.05 }, { yPercent: 2, scale: 1.05, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: SCRUB } });

      const start = (argument: gsap.core.Timeline) => {
        if (entrance.progress() === 1 && !firstStarts.isActive() && !secondStarts.isActive()) argument.restart();
      };
      const listeners = new AbortController();
      const { signal } = listeners;
      // A finger enters too, when it taps.
      first.whole.addEventListener('pointerenter', () => start(firstStarts), { signal });
      second.whole.addEventListener('pointerenter', () => start(secondStarts), { signal });
      link.addEventListener('focusin', () => start(firstStarts), { signal });
      return () => listeners.abort();
    },
    { scope: section },
  );
}
