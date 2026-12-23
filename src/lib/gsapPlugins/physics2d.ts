'use client';

import { Physics2DPlugin } from 'gsap/Physics2DPlugin';
import { gsap } from '../gsap';

gsap.registerPlugin(Physics2DPlugin);

/** Import it for its effect: tweens name it as `physics2D`. */
export { Physics2DPlugin };
