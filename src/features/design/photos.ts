import type { Photo } from './types';

/** Stand-ins until people add their own photo. */
export const SAMPLE_PHOTOS = {
  gauntlets: { src: '/photos/gauntlets.webp', ratio: 1200 / 800 },
  rings: { src: '/photos/rings.webp', ratio: 1071 / 830 },
  thaw: { src: '/photos/thaw.webp', ratio: 736 / 682 },
  reach: { src: '/photos/reach.webp', ratio: 1200 / 900 },
  lilyPortrait: { src: '/photos/lily-portrait.webp', ratio: 1200 / 1600 },
  blossom: { src: '/photos/blossom.webp', ratio: 700 / 495 },
  lilyBook: { src: '/photos/lily-book.webp', ratio: 1200 / 800 },
  reading: { src: '/photos/reading.webp', ratio: 1 },
  veil: { src: '/photos/veil.webp', ratio: 735 / 491 },
  playlist: { src: '/photos/playlist.webp', ratio: 736 / 1308 },
  openHand: { src: '/photos/open-hand.webp', ratio: 400 / 533 },
  maple: { src: '/photos/maple.webp', ratio: 1136 / 852 },
  sea: { src: '/photos/sea.webp', ratio: 1200 / 900 },
  camera: { src: '/photos/camera.webp', ratio: 960 / 1280 },
  coffee: { src: '/photos/coffee.webp', ratio: 1200 / 777 },
  prismLily: { src: '/photos/prism-lily.webp', ratio: 1 },
} as const;

type Placement = Pick<Photo, 'x' | 'y' | 'width'> & Partial<Pick<Photo, 'crop' | 'mono'>>;

export function samplePhoto(id: keyof typeof SAMPLE_PHOTOS, place: Placement): Photo {
  return { ...SAMPLE_PHOTOS[id], sample: true, crop: 'original', mono: true, ...place };
}
