'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Flip } from 'gsap/Flip';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { Physics2DPlugin } from 'gsap/Physics2DPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, DrawSVGPlugin, Flip, MotionPathPlugin, SplitText, Physics2DPlugin);
gsap.defaults({ duration: 0.6, ease: 'power3.out' });

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const canAnimate = () => window.matchMedia(MOTION_OK).matches;

export { CustomEase, Flip, gsap, MotionPathPlugin, ScrollTrigger, SplitText, useGSAP };
