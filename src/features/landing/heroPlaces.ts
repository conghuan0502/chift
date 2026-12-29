/** Stitches across one hero, up to the tip of the finger. */
export const HERO_WIDTH = 89;
export const HERO_HEIGHT = 92;

/** Places a hero turns around, in stitches from its own left edge and its top. The twin has them on the other side. */
export const JOINTS = { shoulder: [41.5, 33.5], neck: [37, 26], feet: [37.5, HERO_HEIGHT] } as const;

/** The eye of the needle that is the sword on its back. */
export const EYE = [58.9, 9.9] as const;

/** Between the finger of a hero and the fold in the middle of the two. */
export const GAP = 1;
