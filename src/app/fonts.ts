import { Archivo, Cormorant } from 'next/font/google';

/** Extra voices for the opening title. The words there need no Vietnamese or extended files up front. */
export const elegant = Cormorant({ weight: '300', style: 'italic', subsets: ['latin'], variable: '--font-elegant' });
export const wide = Archivo({ axes: ['wdth'], subsets: ['latin'], variable: '--font-wide' });
