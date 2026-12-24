'use client';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from '../gsap';

gsap.registerPlugin(ScrollTrigger);

/** Seconds everything that follows the scroll takes to catch up. The same everywhere, so the page moves as one. */
export const SCRUB = 0.6;

/** Also needed by a section whose tweens only name it in `scrollTrigger`, or that has stitches with reveal="scroll". */
export { ScrollTrigger };
