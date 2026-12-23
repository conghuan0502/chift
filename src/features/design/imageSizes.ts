/** Widths the image service of Next.js accepts, from its default settings. */
const WIDTHS = [128, 256, 384, 640, 750, 828, 1080, 1200];

/** The smallest file that is sharp at this many pixels. */
export const widthFor = (pixels: number) => WIDTHS.find((width) => width >= pixels) ?? WIDTHS.at(-1)!;

/** The address of a smaller copy. Photos people added themselves are already in the page. */
export const sizedUrl = (src: string, width: number) =>
  src.startsWith('/') ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src;
