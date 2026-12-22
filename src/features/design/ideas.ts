import type { Locale } from 'next-intl';
import type { AlphabetId } from '@/features/stitch/alphabets';
import type { MotifId } from '@/features/stitch/motifs';
import type { ThreadCode } from '@/features/stitch/threads';
import { samplePhoto } from './photos';
import type { Design, Pattern } from './types';

type Place = Pick<Pattern, 'x' | 'y' | 'cell'>;

const words = (text: string, alphabet: AlphabetId, height: number, thread: ThreadCode, place: Place): Pattern => ({
  id: `words-${text}`,
  spec: { kind: 'text', text, alphabet, height },
  thread,
  ...place,
});

const motif = (id: MotifId, thread: ThreadCode, place: Place): Pattern => ({
  id: `${id}-${place.x}-${place.y}`,
  spec: { kind: 'motif', motif: id },
  thread,
  ...place,
});

/** Shown in the Explore section, each with a photo that no other section uses. */
export const EXPLORE_IDS = ['morning', 'blink', 'growing', 'playlist', 'wish', 'here', 'fell', 'keep-going', 'birthday'] as const;

export type ExploreId = (typeof EXPLORE_IDS)[number];

/** Titles and notes are in the message files, under these ids. */
export type IdeaId = 'thank-you' | 'initials' | 'trip' | 'joke' | 'since' | 'sunday' | 'love' | 'home' | ExploreId;

export interface Idea {
  id: IdeaId;
  design: Design;
}

/** Ready-made designs. The first one is what a new visitor starts from. */
export const IDEAS: [Idea, ...Idea[]] = [
  {
    id: 'thank-you',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'white' },
      photo: samplePhoto('lilyBook', { x: 27, y: 45, width: 94, crop: 'portrait' }),
      patterns: [
        words('Thank', 'loveLetter', 22, '321', { x: 12, y: 16, cell: 2 }),
        words('you', 'loveLetter', 22, '321', { x: 64, y: 148, cell: 2 }),
      ],
    },
  },
  {
    id: 'initials',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'white' },
      photo: samplePhoto('rings', { x: 70, y: 24, width: 70, crop: 'portrait' }),
      patterns: [
        words('R', 'ballroom', 30, '321', { x: 22, y: 14, cell: 1.9 }),
        words('D', 'ballroom', 30, '321', { x: 120, y: 74, cell: 1.9 }),
      ],
    },
  },
  {
    id: 'trip',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'butter' },
      photo: samplePhoto('blossom', { x: 42, y: 40, width: 126, crop: 'landscape', mono: false }),
      patterns: [
        words('spring', 'postcard', 14, '336', { x: 18, y: 18, cell: 2 }),
        words('’26', 'postcard', 14, '336', { x: 146, y: 108, cell: 2 }),
        motif('heart', '321', { x: 126, y: 116, cell: 2 }),
      ],
    },
  },
  {
    id: 'joke',
    design: {
      card: { size: 'photo5x7', orientation: 'landscape', color: 'pink' },
      photo: samplePhoto('gauntlets', { x: 34, y: 28, width: 108, mono: false }),
      patterns: [
        words('ready for', 'plain', 0, '321', { x: 12, y: 13, cell: 1.9 }),
        words('(monday)', 'plain', 0, '321', { x: 56, y: 88, cell: 1.9 }),
      ],
    },
  },
  {
    id: 'since',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'white' },
      photo: samplePhoto('thaw', { x: 48, y: 36, width: 114, crop: 'landscape', mono: false }),
      patterns: [
        words('since', 'diner', 14, '335', { x: 20, y: 18, cell: 2 }),
        words('2019', 'diner', 14, '335', { x: 124, y: 100, cell: 2 }),
        motif('star', '743', { x: 172, y: 22, cell: 1.8 }),
        motif('sparkle', '3325', { x: 160, y: 14, cell: 1.8 }),
        motif('sparkle', '740', { x: 28, y: 112, cell: 1.8 }),
        motif('star', '3325', { x: 14, y: 92, cell: 1.4 }),
      ],
    },
  },
  {
    id: 'sunday',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'night' },
      photo: samplePhoto('reading', { x: 42, y: 45, width: 126, crop: 'landscape', mono: false }),
      patterns: [
        words('Sundays', 'sampler', 0, '3865', { x: 14, y: 12, cell: 2.4 }),
        motif('cherries', '335', { x: 168, y: 106, cell: 2.2 }),
      ],
    },
  },
  {
    id: 'love',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'blue' },
      photo: samplePhoto('prismLily', { x: 29, y: 50, width: 90, crop: 'portrait', mono: false }),
      patterns: [
        words('Love', 'loveLetter', 24, '3865', { x: 14, y: 16, cell: 2 }),
        words('always', 'loveLetter', 18, '3865', { x: 44, y: 148, cell: 1.8 }),
        motif('heart', '321', { x: 20, y: 168, cell: 2 }),
      ],
    },
  },
  {
    id: 'home',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'paper' },
      photo: samplePhoto('reach', { x: 24, y: 54, width: 100, crop: 'portrait', mono: false }),
      patterns: [
        words('home', 'diner', 16, '336', { x: 18, y: 22, cell: 2 }),
        motif('flower', '335', { x: 104, y: 166, cell: 2.4 }),
        motif('flower', '743', { x: 80, y: 180, cell: 1.8 }),
      ],
    },
  },
  {
    id: 'morning',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'white' },
      photo: samplePhoto('coffee', { x: 35, y: 30, width: 140, mono: false }),
      patterns: [
        words('morning,', 'postcard', 14, '740', { x: 12, y: 8, cell: 2 }),
        words('you', 'postcard', 14, '740', { x: 146, y: 110, cell: 2 }),
      ],
    },
  },
  {
    id: 'blink',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'blue' },
      photo: samplePhoto('camera', { x: 26, y: 40, width: 96, mono: false }),
      patterns: [
        words('don’t', 'loveLetter', 20, '3865', { x: 12, y: 10, cell: 1.8 }),
        words('blink', 'loveLetter', 20, '3865', { x: 50, y: 158, cell: 1.8 }),
      ],
    },
  },
  {
    id: 'growing',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'sage' },
      photo: samplePhoto('maple', { x: 44, y: 31, width: 118, mono: false }),
      patterns: [
        words('still', 'postcard', 14, '321', { x: 14, y: 6, cell: 2 }),
        words('growing', 'postcard', 14, '321', { x: 76, y: 110, cell: 2 }),
      ],
    },
  },
  {
    id: 'playlist',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'butter' },
      photo: samplePhoto('playlist', { x: 34, y: 34, width: 80, mono: false }),
      patterns: [
        words('turn it', 'diner', 16, '321', { x: 10, y: 8, cell: 1.9 }),
        words('up!', 'diner', 16, '321', { x: 84, y: 160, cell: 1.9 }),
      ],
    },
  },
  {
    id: 'wish',
    design: {
      card: { size: 'a5', orientation: 'landscape', color: 'sky' },
      photo: samplePhoto('sea', { x: 36, y: 24, width: 138 }),
      patterns: [
        words('wish you', 'loveLetter', 18, '740', { x: 10, y: 6, cell: 1.8 }),
        words('were here', 'loveLetter', 18, '740', { x: 84, y: 106, cell: 1.8 }),
      ],
    },
  },
  {
    id: 'here',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'night' },
      photo: samplePhoto('openHand', { x: 24, y: 22, width: 100, mono: false }),
      patterns: [
        words('I’m here', 'loveLetter', 16, '3865', { x: 18, y: 162, cell: 1.8 }),
      ],
    },
  },
  {
    id: 'fell',
    design: {
      card: { size: 'square', orientation: 'portrait', color: 'white' },
      photo: samplePhoto('maple', { x: 32, y: 32, width: 86, crop: 'square', mono: false }),
      patterns: [
        words('fell for', 'postcard', 14, '321', { x: 10, y: 6, cell: 1.8 }),
        words('you', 'postcard', 14, '321', { x: 86, y: 110, cell: 1.8 }),
      ],
    },
  },
  {
    id: 'keep-going',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'paper' },
      photo: samplePhoto('sea', { x: 27, y: 42, width: 94, crop: 'portrait' }),
      patterns: [
        words('keep', 'diner', 16, '321', { x: 12, y: 12, cell: 1.9 }),
        words('going', 'diner', 16, '321', { x: 46, y: 154, cell: 1.9 }),
      ],
    },
  },
  {
    id: 'birthday',
    design: {
      card: { size: 'a5', orientation: 'portrait', color: 'pink' },
      photo: samplePhoto('lilyPortrait', { x: 32, y: 48, width: 84, mono: false }),
      patterns: [
        words('Happy', 'loveLetter', 20, '321', { x: 12, y: 8, cell: 1.8 }),
        words('birthday', 'loveLetter', 18, '321', { x: 40, y: 164, cell: 1.8 }),
      ],
    },
  },
];

/**
 * Vietnamese wording for the cards that have words, placed by hand because the
 * lengths differ. Only the drawn alphabets have all the Vietnamese marks.
 */
const VIETNAMESE: Partial<Record<IdeaId, Pattern[]>> = {
  'thank-you': [
    words('Cảm ơn', 'loveLetter', 22, '321', { x: 12, y: 8, cell: 1.8 }),
    words('mẹ', 'loveLetter', 22, '321', { x: 80, y: 150, cell: 2 }),
  ],
  trip: [
    words('mùa xuân', 'postcard', 14, '336', { x: 18, y: 12, cell: 1.8 }),
    words('’26', 'postcard', 14, '336', { x: 146, y: 108, cell: 2 }),
    motif('heart', '321', { x: 126, y: 116, cell: 2 }),
  ],
  joke: [
    words('chiến thôi', 'postcard', 14, '321', { x: 12, y: 8, cell: 1.8 }),
    words('(thứ hai)', 'postcard', 14, '321', { x: 42, y: 84, cell: 1.8 }),
  ],
  since: [
    words('thân từ', 'diner', 14, '335', { x: 20, y: 14, cell: 2 }),
    words('2019', 'diner', 14, '335', { x: 124, y: 100, cell: 2 }),
    motif('star', '743', { x: 172, y: 22, cell: 1.8 }),
    motif('sparkle', '3325', { x: 160, y: 14, cell: 1.8 }),
    motif('sparkle', '740', { x: 28, y: 112, cell: 1.8 }),
    motif('star', '3325', { x: 14, y: 92, cell: 1.4 }),
  ],
  sunday: [
    words('Chủ nhật', 'diner', 16, '3865', { x: 14, y: 8, cell: 1.9 }),
    motif('cherries', '335', { x: 168, y: 106, cell: 2.2 }),
  ],
  love: [
    words('Yêu', 'loveLetter', 24, '3865', { x: 14, y: 14, cell: 2 }),
    words('mãi', 'loveLetter', 22, '3865', { x: 50, y: 148, cell: 1.8 }),
    motif('heart', '321', { x: 20, y: 168, cell: 2 }),
  ],
  home: [
    words('là nhà', 'diner', 16, '336', { x: 18, y: 16, cell: 2 }),
    motif('flower', '335', { x: 104, y: 166, cell: 2.4 }),
    motif('flower', '743', { x: 80, y: 180, cell: 1.8 }),
  ],
  birthday: [
    words('Mừng', 'loveLetter', 20, '321', { x: 12, y: 6, cell: 1.8 }),
    words('sinh nhật', 'loveLetter', 18, '321', { x: 30, y: 162, cell: 1.8 }),
  ],
  morning: [
    words('sáng rồi,', 'postcard', 14, '740', { x: 12, y: 4, cell: 2 }),
    words('mình ơi', 'postcard', 14, '740', { x: 98, y: 108, cell: 1.8 }),
  ],
  blink: [
    words('đừng', 'loveLetter', 20, '3865', { x: 12, y: 6, cell: 1.8 }),
    words('chớp mắt', 'loveLetter', 16, '3865', { x: 22, y: 164, cell: 1.8 }),
  ],
  growing: [
    words('vẫn', 'postcard', 14, '321', { x: 12, y: 4, cell: 2 }),
    words('đang lớn', 'postcard', 14, '321', { x: 84, y: 108, cell: 1.7 }),
  ],
  playlist: [
    words('mở to', 'diner', 16, '321', { x: 10, y: 4, cell: 1.9 }),
    words('lên!', 'diner', 16, '321', { x: 76, y: 154, cell: 1.9 }),
  ],
  wish: [
    words('ước gì', 'loveLetter', 18, '740', { x: 10, y: 4, cell: 1.8 }),
    words('có bạn', 'loveLetter', 18, '740', { x: 110, y: 104, cell: 1.8 }),
  ],
  here: [
    words('có mình đây', 'loveLetter', 14, '3865', { x: 14, y: 162, cell: 1.8 }),
  ],
  fell: [
    words('phải lòng', 'postcard', 14, '321', { x: 8, y: 4, cell: 1.8 }),
    words('bạn', 'postcard', 14, '321', { x: 82, y: 110, cell: 1.8 }),
  ],
  'keep-going': [
    words('cố', 'diner', 16, '321', { x: 12, y: 4, cell: 1.9 }),
    words('lên', 'diner', 16, '321', { x: 76, y: 148, cell: 1.9 }),
  ],
};

const translated = IDEAS.map((idea) => {
  const patterns = VIETNAMESE[idea.id];
  return patterns ? { ...idea, design: { ...idea.design, patterns } } : idea;
}) as typeof IDEAS;

/** The ready-made cards, with their words in the reader's language. */
export const ideasFor = (locale: Locale) => (locale === 'vi' ? translated : IDEAS);

/** The card that is taken apart on the landing page. It is not one of the ready-made ones. */
export const layersDesign = (locale: Locale): Design => ({
  card: { size: 'a5', orientation: 'landscape', color: 'sky' },
  photo: samplePhoto('veil', { x: 38, y: 30, width: 134, mono: false }),
  patterns:
    locale === 'vi'
      ? [
          words('Mãi mãi', 'loveLetter', 20, '321', { x: 12, y: 6, cell: 1.8 }),
          words('bên nhau', 'loveLetter', 18, '321', { x: 100, y: 106, cell: 1.8 }),
        ]
      : [
          words('Forever', 'loveLetter', 20, '321', { x: 12, y: 8, cell: 1.8 }),
          words('yours', 'loveLetter', 20, '321', { x: 122, y: 106, cell: 1.8 }),
        ],
});

/** The designs for the Explore section, in its own order. */
export const exploreIdeasFor = (locale: Locale) =>
  EXPLORE_IDS.flatMap((id) => ideasFor(locale).filter((idea) => idea.id === id));

export const findIdea = (id: string, locale: Locale) => ideasFor(locale).find((idea) => idea.id === id);
