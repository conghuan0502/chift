import { gsap } from '@/lib/gsap';
import { SCRUB } from '@/lib/gsapPlugins/scrollTrigger';

/** How the cloth is tilted: rolled in it is seen from the front, and only its flaps show. Open is the same as in Awning.module.css. */
const ROLLED_IN = 87;
const OPEN = 48;
/** How many frames later than its neighbour a flap moves. */
const LATER = 2;

const lean = gsap.utils.clamp(-46, 46);

/** Opens the awning over the shops while they come up over the section before. Its flaps are thrown about by that, and swing until they hang still. */
export function openAwning(section: HTMLElement) {
  const awning = section.querySelector<HTMLElement>('[data-awning]')!;
  const tilt = { now: ROLLED_IN };
  const show = () => awning.style.setProperty('--tilt', `${tilt.now}deg`);
  // From the right, where the needle of the section before went.
  const flaps = [...section.querySelectorAll('[data-awning-flap]')].reverse();
  // Seen from the front, a flap that swings out only looks shorter.
  const shorten = flaps.map((flap) => gsap.quickSetter(flap, 'scaleY') as (part: number) => void);

  // One flap swings, and the others do the same a little later each. That is the wave.
  const past = new Array<number>(flaps.length * LATER).fill(0);
  let [angle, speed] = [0, 0];
  let before = ROLLED_IN;
  let awake = false;
  const swing = (_time: number, passed: number) => {
    // After a hiccup, not all of the lost time at once, or they would fly off.
    const seconds = Math.min(passed, 32) / 1000;
    // The flaps stay behind when the cloth is pushed out.
    const push = lean(((tilt.now - before) / seconds) * 0.9);
    before = tilt.now;
    speed += (90 * (push - angle) - 5 * speed) * seconds;
    angle += speed * seconds;
    past.unshift(angle);
    past.pop();
    shorten.forEach((set, i) => set(Math.cos((past[i * LATER] * Math.PI) / 180)));
    if (past.every((one) => Math.abs(one) < 0.05) && Math.abs(speed) < 0.1) {
      awake = false;
      gsap.ticker.remove(swing);
    }
  };
  const wake = () => {
    if (awake) return;
    awake = true;
    gsap.ticker.add(swing);
  };

  show();
  gsap
    .timeline({ defaults: { ease: 'none', duration: 1 }, onUpdate: () => (show(), wake()), scrollTrigger: { trigger: section, start: 'top 88%', end: 'top 30%', scrub: SCRUB } })
    .to(tilt, { now: OPEN }, 0)
    .fromTo(awning.querySelector('[data-awning-shade]'), { scaleY: 0.35 }, { scaleY: 1 }, 0);

  return () => {
    gsap.ticker.remove(swing);
    awning.style.removeProperty('--tilt');
    gsap.set(flaps, { clearProps: 'transform' });
  };
}
