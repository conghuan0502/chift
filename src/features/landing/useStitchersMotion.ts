'use client';

import { type RefObject, useLayoutEffect, useRef } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { Observer } from '@/lib/gsapPlugins/observer';
import { SCRUB, ScrollTrigger } from '@/lib/gsapPlugins/scrollTrigger';
import { SplitText } from '@/lib/gsapPlugins/splitText';
import { hemCloth } from './clothMotion';

/** When the page moves the row. Otherwise it is scrolled by hand. The same condition as in Stitchers.module.css. */
const SLIDES = '(prefers-reduced-motion: no-preference) and (min-height: 500px)';
/** Where the top of a post hangs, below the top of the row. Same as --peg in Stitchers.module.css. */
const PEG = 34;
/** Where the thread runs between posts. */
const HIGH = 14;
/** How far the hole in a post is below its top. Same as .hole in Stitchers.module.css. */
const HOLE = 12;
/** Half as high as the loop through a post, before and after the thread is pulled tight. */
const LOOSE = 32;
const TIGHT = 8;
/** How far across the screen the needle ties a post on. */
const TIES_AT = 0.72;
/** How much lower a post is when it comes in from the side, and how far across the screen it is up. That has to be before it is tied on. */
const BELOW = 120;
const UP_AT = 0.92;
/** How each post lies before it is tied on, in degrees. */
const TILTS = [-4.5, 4, -3.5, 4.5];

const { clamp, interpolate } = gsap.utils;

/** Middles of the posts along the thread. Not moved by transforms, so posts that swing do not count. */
const middles = (posts: HTMLElement[]) => posts.map((post) => post.offsetLeft + post.offsetWidth / 2);

/** The loop through a post and how low the thread is there. A pull of 0 is loose and 1 is tight. Springing back, it can be more. */
const loopAt = (pull: number) => Math.max(3, interpolate(LOOSE, TIGHT, pull));
const lowAt = (pull: number) => interpolate(HIGH, PEG + HOLE - 2 * TIGHT, pull);
/** How far a post is from where it ends up. Its hole is always in the bottom of the loop. */
const dropAt = (pull: number) => lowAt(pull) + 2 * loopAt(pull) - HOLE - PEG;

/** A thread from edge to edge, in pieces: up to a post, the loop through it, up to the next one, and so on to the end. */
function threadThrough(pegs: number[], pulls: number[], width: number) {
  let [fromX, fromY] = [-20, 0];
  const to = (x: number, y: number) => {
    const half = (fromX + x) / 2;
    const curve = `C${half} ${fromY} ${half} ${y} ${x} ${y}`;
    [fromX, fromY] = [x, y];
    return curve;
  };
  const pieces = pegs.flatMap((x, i) => {
    const low = lowAt(pulls[i]);
    const high = loopAt(pulls[i]);
    const arc = `A${high * 0.8} ${high} 0 0 1 ${x}`;
    return [(i ? to((pegs[i - 1] + x) / 2, HIGH) : `M${fromX} ${fromY}`) + to(x, low), `${arc} ${low + 2 * high}${arc} ${low}`];
  });
  return [...pieces, to(width + 20, 0)];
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
  /** How tight the thread is at each post. All of them hang, unless the motion has yet to tie them. */
  const pulls = useRef<number[]>([]);
  const lay = useRef(() => {});

  // The thread is there without motion too, and follows the size of the row.
  useLayoutEffect(() => {
    const line = root.current!.querySelector<HTMLElement>('[data-line]')!;
    const thread = line.querySelector('[data-thread]')!;
    const posts = [...line.querySelectorAll<HTMLElement>('[data-post]')];
    pulls.current = posts.map(() => 1);
    lay.current = () => thread.setAttribute('d', threadThrough(middles(posts), pulls.current, line.offsetWidth).join(''));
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
        const thread = line.querySelector<SVGPathElement>('[data-thread]')!;
        const needle = line.querySelector('[data-needle]')!;
        const posts = gsap.utils.toArray<HTMLElement>('[data-post]');
        stage.scrollLeft = 0;

        // The title falls from the thread, letter by letter as the needle passes over.
        const { chars } = SplitText.create('[data-title]', { type: 'words,chars' });
        const falls = chars.map((char) =>
          gsap.from(char, { y: -120, rotation: gsap.utils.random(-50, 50), opacity: 0, duration: 1.1, ease: 'elastic.out(1, 0.6)', paused: true }),
        );

        // ---- Where everything is ----

        /** A copy of the thread that is not on the page. Asking the real one where a point is makes the browser lay out the page first. */
        const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        /** How wide the screen is, and half of each post. */
        let wide = 0;
        let halves: number[] = [];
        /** How far the row goes, and how long the page stays for it. */
        let travel = 0;
        let run = 0;
        /** How much everything below the section moves because of its new length, if that is what people are looking at. */
        let shifted = 0;
        let pegs: number[] = [];
        let letters: number[] = [];
        /** How much thread there is up to the start and the end of each loop, all of them loose. */
        let loops: { start: number; end: number }[] = [];
        /** How much thread is out after so much scrolling. In between it is spread evenly. */
        let stops: { scrolled: number; out: number }[] = [];
        const measure = () => {
          wide = stage.clientWidth;
          halves = posts.map((post) => post.offsetWidth / 2);
          travel = Math.max(0, line.offsetWidth - wide);
          pegs = middles(posts);
          const left = line.getBoundingClientRect().left;
          letters = chars.map((char) => char.getBoundingClientRect().left - left);

          const pieces = threadThrough(pegs, posts.map(() => 0), line.offsetWidth);
          const lengths = pieces.map((_, i) => {
            probe.setAttribute('d', pieces.slice(0, i + 1).join(''));
            return probe.getTotalLength();
          });
          loops = pegs.map((_, i) => ({ start: lengths[2 * i], end: lengths[2 * i + 1] }));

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
            { scrolled: run, out: lengths.at(-1)! },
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

        const lower = posts.map((post) => gsap.quickSetter(post, 'y', 'px') as (y: number) => void);
        const place = () => {
          const x = gsap.getProperty(line, 'x') as number;
          posts.forEach((_, i) => {
            const pull = pulls.current[i];
            const outside = clamp(0, 1, (pegs[i] + x - UP_AT * wide) / ((1 - UP_AT) * wide + halves[i]));
            // Once it is tied on it stays with its loop, also when the row goes back.
            lower[i](dropAt(pull) + BELOW * outside * (1 - clamp(0, 1, pull)));
          });
        };
        const hang = () => {
          lay.current();
          probe.setAttribute('d', thread.getAttribute('d')!);
          place();
          follow();
        };
        /** The thread, the loop and the post are one: all of them follow from how tight it is. */
        const pullOf = posts.map((_, i) => ({
          get tight() {
            return pulls.current[i];
          },
          set tight(tight: number) {
            pulls.current[i] = tight;
          },
        }));
        pulls.current = posts.map(() => 0);
        const tied = posts.map((post, i) => {
          const find = gsap.utils.selector(post);
          return gsap
            .timeline({ paused: true })
            .to(pullOf[i], { tight: 1, duration: 1.5, ease: 'elastic.out(1, 0.38)', onUpdate: hang }, 0)
            .fromTo(find('[data-hang]'), { rotation: TILTS[i % TILTS.length] }, { rotation: 0, duration: 1.9, ease: 'elastic.out(1, 0.36)' }, 0)
            // Only see-through and not hidden, so the keyboard can still get there.
            .from(find('[data-caption]'), { y: 20, opacity: 0, clearProps: 'transform,opacity' }, 0.3);
        });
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
          // A loop that was pulled tight has less thread in it. The needle does not notice.
          const saved = loops.reduce((sum, { start, end }, i) => (out >= end ? sum + (end - start) * (1 - loopAt(pulls.current[i]) / LOOSE) : sum), 0);
          const at = out - saved;
          const to = probe.getPointAtLength(Math.max(1, at));
          const from = probe.getPointAtLength(Math.max(0, at - 1));
          const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
          thread.style.strokeDasharray = `${at} 99999`;
          // Set as an attribute, so it turns around the end of the thread and not around its middle.
          needle.setAttribute('transform', `translate(${to.x} ${to.y}) rotate(${angle})`);
          needle.setAttribute('visibility', furthest > 0 && furthest < 2 ? 'visible' : 'hidden');
          falls.forEach((fall, i) => {
            if (to.x > letters[i] && fall.paused()) fall.play();
          });
        };
        const reach = (reached: number) => {
          // While the page is measured, all of it is played through once. That does not count before the section is reached.
          if (arrive?.scrollTrigger?.progress) furthest = Math.max(furthest, reached);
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
            if (Math.max(0, line.offsetWidth - stage.clientWidth) !== travel) ScrollTrigger.refresh(true);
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
            // The bottom of a post stays behind when its top is moved.
            one.speed += (one.stiff * (lean(speed * 0.004) - one.angle) - 2.6 * one.speed) * seconds;
            one.angle += one.speed * seconds;
            // What is not tied on yet does not swing.
            turn[i](one.angle * clamp(0, 1, pulls.current[i]));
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
          onUpdate: () => {
            place();
            wake();
          },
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

        // A post that is late takes the place of its sewn layout, which is pulled up. One that is in time is simply there.
        const uncover = posts.map((post) => {
          const waiting = post.querySelector('[data-waiting]');
          return (
            gsap
              .timeline({ paused: true })
              .set(waiting, { visibility: 'visible' }, 0)
              // It has loaded a moment before it shows anything.
              .fromTo(
                waiting,
                { clipPath: 'inset(0% 0% 0% 0%)' },
                { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'power3.inOut', immediateRender: false, clearProps: 'visibility,clipPath' },
                0.5,
              )
          );
        });
        // Loading does not bubble, so it is caught on the way down.
        const onLoad = (event: Event) => {
          const i = posts.findIndex((post) => post.contains(event.target as Node));
          if (i >= 0) uncover[i].restart();
        };
        section.addEventListener('load', onLoad, { signal, capture: true });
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
          thread.style.removeProperty('stroke-dasharray');
          needle.setAttribute('visibility', 'hidden');
          pulls.current = posts.map(() => 1);
          lay.current();
        };
      });
    },
    { scope: root },
  );
}
