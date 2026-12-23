'use client';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from '../gsap';

gsap.registerPlugin(ScrollTrigger);

/** Also needed by a section whose tweens only name it in `scrollTrigger`, or that has stitches with reveal="scroll". */
export { ScrollTrigger };
