'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

// Used on every page. The other plugins are in gsapPlugins, so a page only loads its own.
gsap.registerPlugin(useGSAP, DrawSVGPlugin);
gsap.defaults({ duration: 0.6, ease: 'power3.out' });

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const canAnimate = () => window.matchMedia(MOTION_OK).matches;

export { gsap, useGSAP };
