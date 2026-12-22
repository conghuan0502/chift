import {
  Anton,
  Bungee,
  Great_Vibes,
  Jacquard_12,
  Jersey_10,
  Lobster,
  Pacifico,
  Patrick_Hand,
  Pinyon_Script,
  Playball,
  Playfair_Display,
  Press_Start_2P,
} from 'next/font/google';

const ballroom = Pinyon_Script({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const loveLetter = Great_Vibes({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const postcard = Playball({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const diner = Pacifico({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const sampler = Jacquard_12({ weight: '400', subsets: ['latin', 'latin-ext'], preload: false });
const plain = Jersey_10({ weight: '400', subsets: ['latin', 'latin-ext'], preload: false });
const cafe = Lobster({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const bookshop = Playfair_Display({ weight: '700', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const poster = Anton({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const pencil = Patrick_Hand({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const marquee = Bungee({ weight: '400', subsets: ['latin', 'latin-ext', 'vietnamese'], preload: false });
const arcade = Press_Start_2P({ weight: '400', subsets: ['latin', 'latin-ext'], preload: false });

interface AlphabetBase {
  family: string;
  weight?: number;
}

/** Drawn letters are charted at any height, given in stitches for a capital. */
interface DrawnAlphabet extends AlphabetBase {
  kind: 'drawn';
  heights: { min: number; max: number; initial: number };
}

/** Pixel letters were designed on a stitch grid and have one fixed height. */
interface PixelAlphabet extends AlphabetBase {
  kind: 'pixel';
  /** Font pixels per em. */
  unitsPerEm: number;
}

export type Alphabet = DrawnAlphabet | PixelAlphabet;

export const ALPHABETS = {
  ballroom: {
    kind: 'drawn',
    family: ballroom.style.fontFamily,
    heights: { min: 18, max: 48, initial: 28 },
  },
  loveLetter: {
    kind: 'drawn',
    family: loveLetter.style.fontFamily,
    heights: { min: 16, max: 44, initial: 24 },
  },
  postcard: {
    kind: 'drawn',
    family: postcard.style.fontFamily,
    heights: { min: 10, max: 32, initial: 15 },
  },
  diner: {
    kind: 'drawn',
    family: diner.style.fontFamily,
    heights: { min: 12, max: 32, initial: 17 },
  },
  cafe: {
    kind: 'drawn',
    family: cafe.style.fontFamily,
    heights: { min: 12, max: 34, initial: 17 },
  },
  bookshop: {
    kind: 'drawn',
    family: bookshop.style.fontFamily,
    weight: 700,
    heights: { min: 12, max: 40, initial: 18 },
  },
  pencil: {
    kind: 'drawn',
    family: pencil.style.fontFamily,
    heights: { min: 12, max: 32, initial: 18 },
  },
  poster: {
    kind: 'drawn',
    family: poster.style.fontFamily,
    heights: { min: 10, max: 34, initial: 16 },
  },
  marquee: {
    kind: 'drawn',
    family: marquee.style.fontFamily,
    heights: { min: 9, max: 28, initial: 12 },
  },
  sampler: {
    kind: 'pixel',
    family: sampler.style.fontFamily,
    unitsPerEm: 21,
  },
  plain: {
    kind: 'pixel',
    family: plain.style.fontFamily,
    unitsPerEm: 56 / 3,
  },
  arcade: {
    kind: 'pixel',
    family: arcade.style.fontFamily,
    unitsPerEm: 8,
  },
} satisfies Record<string, Alphabet>;

export type AlphabetId = keyof typeof ALPHABETS;

export const ALPHABET_IDS = Object.keys(ALPHABETS) as AlphabetId[];
/** The few offered on the landing page. The studio has them all. */
export const FIRST_ALPHABET_IDS: AlphabetId[] = ['ballroom', 'loveLetter', 'postcard', 'diner', 'sampler', 'plain'];
export const alphabetOf = (id: AlphabetId): Alphabet => ALPHABETS[id];

export function initialHeight(id: AlphabetId) {
  const alphabet = alphabetOf(id);
  return alphabet.kind === 'drawn' ? alphabet.heights.initial : 0;
}
