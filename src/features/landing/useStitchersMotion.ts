'use client';

import { type RefObject, useLayoutEffect, useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { Observer } from '@/lib/gsapPlugins/observer';
import { SCRUB, ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';
import { SplitText } from '@/lib/gsapPlugins/splitText';
import { hemCloth } from './clothMotion';
import { startCurve } from './curve';

/** When the page moves the row. Otherwise it is scrolled by hand. The same condition as in Stitchers.module.css. */
const SLIDES = '(prefers-reduced-motion: no-preference) and (min-height: 500px)';
/** Where the top of a post hangs, below the top of the row. Same as --peg in Stitchers.module.css. */
const PEG = 34;
/** Where the thread runs between posts. */
const HIGH = 14;
/** How far the hole in a post is below its top. Same as .hole in Stitchers.module.css. */
const HOLE = 12;
/** Half as high as the loop through a post, before and after the thread is pulled tight. */
const LOOSE = 16;
const TIGHT = 8;
/** How far across the screen the needle ties a post on. */
const TIES_AT = 0.72;

/** How much of the width of a post can be seen beside its place while it swings, in halves. */
const SWAYS = 1.5;

const { clamp, interpolate } = gsap.utils;

/** Middles of the posts along the thread. Not moved by transforms, so posts that swing do not count. */
const middles = (posts: HTMLElement[]) => posts.map((post) => post.offsetLeft + post.offsetWidth / 2);

/** The loop through a post. A pull of 0 is loose and 1 is tight. Springing back, it can be more. */
const loopAt = (pull: number) => Math.max(3, interpolate(LOOSE, TIGHT, pull));
/** How low the thread is there. The hole in the post is always in the bottom of the loop, so a post stays where it is while the thread is pulled. */
const lowAt = (pull: number) => PEG + HOLE - 2 * loopAt(pull);

/**
 * A thread from edge to edge, in pieces: up to a post, the loop through it, up to the next one, and so on to the end.
 * `ends` is how much thread there is up to the end of each of them.
 */
function threadThrough(pegs: number[], pulls: number[], width: number) {
  let [fromX, fromY] = [-20, 0];
  const curve = startCurve(fromX, fromY);
  const ends: number[] = [];
  const to = (x: number, y: number) => {
    const half = (fromX + x) / 2;
    curve.to(half, fromY, half, y, x, y);
    [fromX, fromY] = [x, y];
  };
  pegs.forEach((x, i) => {
    if (i) to((pegs[i - 1] + x) / 2, HIGH);
    to(x, lowAt(pulls[i]));
    ends.push(curve.length());
    const high = loopAt(pulls[i]);
    curve.halfRound(high * 0.8, high);
    curve.halfRound(high * 0.8, -high);
    ends.push(curve.length());
  });
  to(width + 20, 0);
  ends.push(curve.length());
  return { curve, ends };
}

/** The same place in a thread after its loops were pulled: as far along the same piece. */
function movedAlong(out: number, before: number[], now: number[]) {
  const next = before.findIndex((end) => end >= out);
  if (next < 0) return now[now.length - 1];
  const [start, startNow] = next ? [before[next - 1], now[next - 1]] : [0, 0];
  return startNow + ((out - start) / (before[next] - start)) * (now[next] - startNow);
}

/** Only once, or turning a phone would bring people back to where they came in. */
let cameIn = false;

/**
 * A link to a place below the section, such as /#questions, is followed by the browser before the section has its length.
 * So it is followed again. After a reload the browser goes back to where people were, and that is left alone.
 */
function followAgain(section: HTMLElement) {
  if (cameIn) return;
  cameIn = true;
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (!location.hash || visit?.type !== 'navigate' || visit.name !== location.href) return;
  const target = document.getElementById(location.hash.slice(1));
  if (target && section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) target.scrollIntoView();
}

/** Scrolling down slides the row to the left, while a needle goes ahead of it and ties the posts to its thread. */
export function useStitchersMotion(root: RefObject<HTMLElement | null>) {
  /** How tight the thread is at each post. */
  const pulls = useRef<number[]>([]);
  const thread = useRef<ReturnType<typeof threadThrough>>(null);
  /** Draws the thread. Only when the row has another size it has to look for the posts first. */
  const lay = useRef((_measured?: { pegs: number[]; width: number }) => {});

  // The thread is there without motion too, and follows the size of the row.
  useLayoutEffect(() => {
    const line = root.current!.querySelector<HTMLElement>('[data-line]')!;
    const path = line.querySelector('[data-thread]')!;
    const posts = [...line.querySelectorAll<HTMLElement>('[data-post]')];
    pulls.current = posts.map(() => 1);
    lay.current = ({ pegs, width } = { pegs: middles(posts), width: line.offsetWidth }) => {
      thread.current = threadThrough(pegs, pulls.current, width);
      path.setAttribute('d', thread.current.curve.path());
    };
    lay.current();
    const observer = new ResizeObserver(() => lay.current());
    observer.observe(line);
    return () => observer.disconnect();
  }, [root]);

  useGSAP(
    () => {
      gsap.matchMedia().add(SLIDES, () => {
        const section = root.current!;
        const stage = section.querySelector<HTMLElement>('[data-stage]')!;
        const line = stage.querySelector<HTMLElement>('[data-line]')!;
        const path = line.querySelector<SVGPathElement>('[data-thread]')!;
        const needle = line.querySelector('[data-needle]')!;
        const posts = gsap.utils.toArray<HTMLElement>('[data-post]');
        stage.scrollLeft = 0;

        // The title falls from the thread, letter by letter as the needle passes over.
        const { chars } = SplitText.create('[data-title]', { type: 'words,chars' });
        const falls = chars.map((char) =>
          gsap.from(char, { y: -120, rotation: gsap.utils.random(-50, 50), opacity: 0, duration: 1.1, ease: 'elastic.out(1, 0.6)', paused: true }),
        );

        // ---- Where everything is ----

        /** How wide the screen is, and half of each post. */
        let wide = 0;
        let halves: number[] = [];
        /** How far the row goes, and how long the page stays for it. */
        let travel = 0;
        let run = 0;
        /** How much everything below the section moves because of its new length, if that is what people are looking at. */
        let shifted = 0;
        let pegs: number[] = [];
        let width = 0;
        let letters: number[] = [];
        /** How much thread there is up to the end of each piece, and up to the start and the end of each loop, all of them loose. */
        let ends: number[] = [];
        let loops: { start: number; end: number }[] = [];
        /** How much thread is out after so much scrolling. In between it is spread evenly. */
        let stops: { scrolled: number; out: number }[] = [];
        const measure = () => {
          wide = stage.clientWidth;
          halves = posts.map((post) => post.offsetWidth / 2);
          width = line.offsetWidth;
          travel = Math.max(0, width - wide);
          pegs = middles(posts);
          const left = line.getBoundingClientRect().left;
          letters = chars.map((char) => char.getBoundingClientRect().left - left);

          ({ ends } = threadThrough(pegs, posts.map(() => 0), width));
          loops = pegs.map((_, i) => ({ start: ends[2 * i], end: ends[2 * i + 1] }));

          // The needle waits at a post until that is tied on, and then hurries to the next one.
          const tying = clamp(70, 120, wide * 0.08);
          const between = 50;
          // After the last post is tied on, the page stays a little longer to look at it.
          const long = Math.max(travel + stage.clientHeight * 0.35, pegs.length * (tying + between) + 2 * between);
          shifted = run && section.getBoundingClientRect().top + run <= 0 ? long - run : 0;
          run = long;
          let free = between;
          const ties = pegs.map((peg) => {
            const at = Math.max(free, peg - TIES_AT * wide);
            free = at + tying + between;
            return at;
          });
          let latest = run - between;
          for (let i = ties.length - 1; i >= 0; i--) {
            ties[i] = Math.min(ties[i], latest - tying);
            latest = ties[i] - between;
          }
          const ready = Math.min(TIES_AT * wide, pegs[0] - 60) + 20;
          stops = [
            { scrolled: 0, out: ready },
            ...ties.flatMap((scrolled, i) => [
              { scrolled, out: loops[i].start },
              { scrolled: scrolled + tying, out: loops[i].end },
            ]),
            { scrolled: run, out: ends[ends.length - 1] },
          ];
          section.style.setProperty('--run', `${run}px`);
        };
        /** From 0 to 1 the section comes into view, and from there to 2 the row slides. */
        const outAt = (reached: number) => {
          if (reached <= 1) return stops[0].out * reached;
          const scrolled = (reached - 1) * run;
          const next = Math.max(1, stops.findIndex((stop) => stop.scrolled >= scrolled));
          const [from, to] = [stops[next - 1], stops[next]];
          return gsap.utils.mapRange(from.scrolled, to.scrolled, from.out, to.out, scrolled);
        };

        // ---- Tying a post on ----

        const hang = () => {
          lay.current({ pegs, width });
          follow();
        };
        const pullOf = posts.map((_, i) => ({
          get tight() {
            return pulls.current[i];
          },
          set tight(tight: number) {
            pulls.current[i] = tight;
          },
        }));
        pulls.current = posts.map(() => 0);
        const tied = pullOf.map((pull) => gsap.to(pull, { tight: 1, duration: 1.3, ease: 'elastic.out(1, 0.38)', paused: true, onUpdate: hang }));
        /** A tug at the thread: the loop gives a little and pulls tight again. */
        const tugs = pullOf.map((pull) =>
          gsap
            .timeline({ paused: true })
            .to(pull, { tight: 0.62, duration: 0.16, ease: 'power2.out', onUpdate: hang })
            .to(pull, { tight: 1, duration: 1.2, ease: 'elastic.out(1, 0.35)', onUpdate: hang }),
        );

        // ---- The needle ----

        // It only goes forward: back up the page the posts stay tied on, so their thread stays too.
        let furthest = 0;
        const follow = () => {
          // Taking the motion down moves everything one last time.
          if (!root.current) return;
          const out = outAt(furthest);
          loops.forEach(({ end }, i) => {
            if (out >= end && tied[i].paused() && !tied[i].progress()) tied[i].play();
          });
          const { curve, ends: endsNow } = thread.current!;
          // A loop that was pulled tight has less thread in it. The needle does not notice.
          const at = movedAlong(out, ends, endsNow);
          const [x, y] = curve.at(Math.max(1, at));
          const [fromX, fromY] = curve.at(Math.max(0, at - 1));
          const angle = (Math.atan2(y - fromY, x - fromX) * 180) / Math.PI;
          path.style.strokeDasharray = `${at} 99999`;
          // Set as an attribute, so it turns around the end of the thread and not around its middle.
          needle.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
          needle.setAttribute('visibility', furthest > 0 && furthest < 2 ? 'visible' : 'hidden');
          falls.forEach((fall, i) => {
            if (x > letters[i] && fall.paused()) fall.play();
          });
        };
        const reach = (reached: number) => {
          // While the page is measured, all of it is played through once. That does not count before the section is reached.
          if (!arrive?.scrollTrigger?.progress || reached <= furthest) return;
          furthest = reached;
          follow();
        };

        measure();
        followAgain(section);
        // Before the places of everything further down the page are worked out.
        ScrollTrigger.addEventListener('refreshInit', measure);
        // A post gets its real width once its platform tells how tall it is, and then the row is longer or shorter.
        const remeasure = gsap
          .delayedCall(0.3, () => {
            // A resized window is measured without this.
            if (line.offsetWidth !== width) ScrollTrigger.refresh(true);
          })
          .pause();
        const resized = new ResizeObserver(() => remeasure.restart(true));
        resized.observe(line);

        // ---- What hangs, swings ----

        const turn = gsap.utils.toArray<HTMLElement>('[data-sway]').map((sway) => gsap.quickSetter(sway, 'rotation', 'deg') as (angle: number) => void);
        // A bit stiffer or slacker each, so they do not swing in step.
        const swings = posts.map((_, i) => ({ angle: 0, speed: 0, stiff: 34 + ((i * 7) % 12) }));
        const lean = clamp(-5, 5);
        let before = 0;
        let awake = false;
        const swing = (_time: number, passed: number) => {
          // After a hiccup, not all of the lost time at once, or it would fly off.
          const seconds = Math.min(passed, 32) / 1000;
          const x = gsap.getProperty(line, 'x') as number;
          const speed = (x - before) / seconds;
          before = x;
          let still = Math.abs(speed) < 1;
          swings.forEach((one, i) => {
            // What is not tied on yet does not swing.
            if (!tied[i].progress()) return;
            // The bottom of a post stays behind when its top is moved.
            one.speed += (one.stiff * (lean(speed * 0.004) - one.angle) - 2.6 * one.speed) * seconds;
            one.angle += one.speed * seconds;
            // Out of sight it goes on, but nothing has to be drawn.
            const middle = pegs[i] + x;
            if (middle > -SWAYS * halves[i] && middle < wide + SWAYS * halves[i]) turn[i](one.angle);
            if (Math.abs(one.angle) > 0.02 || Math.abs(one.speed) > 0.05) still = false;
          });
          if (still) {
            awake = false;
            gsap.ticker.remove(swing);
          }
        };
        const wake = () => {
          if (awake) return;
          awake = true;
          gsap.ticker.add(swing);
        };

        // ---- The page moves it ----

        const coming = { part: 0 };
        const sliding = { part: 0 };
        let arrive: gsap.core.Tween | undefined;
        hang();
        // On the way in the thread crosses the title.
        arrive = gsap.to(coming, {
          part: 1,
          ease: 'none',
          onUpdate: () => reach(coming.part),
          scrollTrigger: { trigger: section, start: 'top 60%', end: 'top top', scrub: SCRUB },
        });
        // Pixel for pixel, so the row moves exactly as fast as the page would.
        const row = gsap.to(line, {
          x: () => -travel,
          ease: 'none',
          onUpdate: wake,
          scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${travel}`, scrub: SCRUB, invalidateOnRefresh: true },
        });
        const sew = gsap.to(sliding, {
          part: 1,
          ease: 'none',
          onUpdate: () => sliding.part && reach(1 + sliding.part),
          scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${run}`, scrub: SCRUB },
        });
        // Measured again, the page can be somewhere else in the section. The tweens go there without telling.
        const catchUp = () => {
          // The posts are late, and give the row its real length while people may already read on below it.
          if (shifted) window.scrollBy({ top: shifted, behavior: 'instant' });
          shifted = 0;
          reach(sliding.part ? 1 + sliding.part : coming.part);
          hang();
        };
        ScrollTrigger.addEventListener('refresh', catchUp);

        // ---- On to the next section ----

        // The needle comes back to hem the green cloth, and brushes the posts on its way.
        const leaveCloth = hemCloth(section.querySelector('[data-cloth]')!, (from, to) => {
          const x = gsap.getProperty(line, 'x') as number;
          pegs.forEach((peg, i) => {
            if (peg + x > from || peg + x <= to) return;
            swings[i].speed += 15;
            wake();
          });
        });

        // ---- Hands and keys ----

        // A finger that pushes the row itself scrolls the page by as much. A post keeps the touches that start on it, except those up and down.
        Observer.create({
          target: stage,
          type: 'touch',
          lockAxis: true,
          onChangeX: ({ deltaX }) => {
            const { start, end } = sew.scrollTrigger!;
            // Never past the ends, so a sideways push does not leave the section.
            if (window.scrollY < start || window.scrollY > end) return;
            window.scrollTo({ top: clamp(start, end, window.scrollY - deltaX), behavior: 'instant' });
          },
        });

        // The keyboard can reach a post that is still off to the side, so the page scrolls to where it is in view.
        let tabbing = false;
        const onKey = (event: KeyboardEvent) => {
          if (event.key === 'Tab') tabbing = true;
        };
        const onPointer = () => {
          tabbing = false;
        };
        const bringIntoView = () => {
          const i = posts.findIndex((post) => post.contains(document.activeElement));
          if (!tabbing || i < 0) return;
          const x = clamp(0, travel, pegs[i] - stage.clientWidth / 2);
          window.scrollTo({ top: row.scrollTrigger!.start + x });
        };
        const listeners = new AbortController();
        const { signal } = listeners;

        posts.forEach((post, i) => {
          // A post is pushed away from the side the mouse comes in on.
          const onEnter = ({ pointerType, clientX }: PointerEvent) => {
            if (pointerType !== 'mouse' || tied[i].progress() < 1) return;
            const { left, width } = post.getBoundingClientRect();
            swings[i].speed += gsap.utils.mapRange(0, width, -16, 16, clamp(0, width, clientX - left));
            wake();
            if (!tugs[i].isActive()) tugs[i].restart();
          };
          post.addEventListener('pointerenter', onEnter, { signal });
        });
        window.addEventListener('keydown', onKey, { signal, capture: true });
        window.addEventListener('pointerdown', onPointer, { signal, capture: true });
        section.addEventListener('focusin', bringIntoView, { signal });
        // Going into an embedded post is not told as focus, only as leaving this page.
        window.addEventListener('blur', bringIntoView, { signal });

        return () => {
          listeners.abort();
          resized.disconnect();
          leaveCloth();
          gsap.ticker.remove(swing);
          ScrollTrigger.removeEventListener('refreshInit', measure);
          ScrollTrigger.removeEventListener('refresh', catchUp);
          section.style.removeProperty('--run');
          path.style.removeProperty('stroke-dasharray');
          needle.setAttribute('visibility', 'hidden');
          pulls.current = posts.map(() => 1);
          lay.current();
        };
      });
    },
    { scope: root },
  );
}
