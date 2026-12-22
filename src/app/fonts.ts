import { Archivo, Cormorant, Instrument_Serif, Noto_Serif_Display } from 'next/font/google';

export const serif = Instrument_Serif({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--font-serif' });
/** Instrument Serif has no Vietnamese letters, so those pages use this narrowed serif instead. */
export const serifVietnamese = Noto_Serif_Display({
  axes: ['wdth'],
  subsets: ['latin', 'vietnamese'],
  variable: '--font-serif',
  preload: false,
});

/** Extra voices for the opening title. */
export const elegant = Cormorant({ weight: '300', style: 'italic', subsets: ['latin', 'vietnamese'], variable: '--font-elegant' });
export const wide = Archivo({ axes: ['wdth'], subsets: ['latin', 'vietnamese'], variable: '--font-wide' });
