import { shade } from '../../lib/color.ts';

/** Stranded cotton colours with their DMC numbers. Screen colours are approximate. */
/** In rows of six, by colour. */
export const THREADS = [
  { code: '815', hex: '#7d0f22' },
  { code: '498', hex: '#a3132c' },
  { code: '321', hex: '#cb2030' },
  { code: '666', hex: '#e4263e' },
  { code: '351', hex: '#e8685f' },
  { code: '335', hex: '#e2566f' },
  { code: '3805', hex: '#ee4a8a' },
  { code: '3326', hex: '#f4a9b4' },
  { code: '818', hex: '#fbdcdc' },
  { code: '718', hex: '#9b2463' },
  { code: '550', hex: '#5a1f52' },
  { code: '333', hex: '#5d5391' },
  { code: '209', hex: '#a27fae' },
  { code: '211', hex: '#dfcbe3' },
  { code: '336', hex: '#28386b' },
  { code: '798', hex: '#4569a8' },
  { code: '996', hex: '#2fb4e3' },
  { code: '3325', hex: '#a9c9e2' },
  { code: '3810', hex: '#3f8a98' },
  { code: '943', hex: '#1f9e84' },
  { code: '500', hex: '#1c4a3a' },
  { code: '3346', hex: '#476b3b' },
  { code: '702', hex: '#3f9a35' },
  { code: '704', hex: '#97c93d' },
  { code: '3078', hex: '#fbf3c0' },
  { code: '743', hex: '#f7cb62' },
  { code: '444', hex: '#fdd20e' },
  { code: '729', hex: '#cca253' },
  { code: '740', hex: '#f28019' },
  { code: '436', hex: '#c8935a' },
  { code: '433', hex: '#7b4a25' },
  { code: '801', hex: '#653a1e' },
  { code: '310', hex: '#1b1a1c' },
  { code: '317', hex: '#6b6d70' },
  { code: '415', hex: '#cfd0d4' },
  { code: '3865', hex: '#f7f5ee' },
] as const;

export type ThreadCode = (typeof THREADS)[number]['code'];

const RED = THREADS.find((t) => t.code === '321')!;

export const threadOf = (code: ThreadCode) => THREADS.find((t) => t.code === code) ?? RED;

/** Metres of thread, counting the front, the back and about a third extra for tails. */
export const threadLength = (stitches: number, cellMm: number) =>
  (stitches * cellMm * (2 * Math.SQRT2 + 2) * 1.35) / 1000;

/** A thread's colour for small samples on white, where pale thread would disappear. */
export function sampleColor(code: ThreadCode) {
  const { hex } = threadOf(code);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 205 ? shade(hex, -0.25) : hex;
}
