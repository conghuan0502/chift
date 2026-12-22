/** Red, green and blue of a hex colour, from 0 to 255. */
export const channelsOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Mixes a hex colour towards black (negative amount) or white (positive). */
export function shade(hex: string, amount: number): string {
  const target = amount < 0 ? 0 : 255;
  const mixed = channelsOf(hex).map((c) => Math.round(c + (target - c) * Math.abs(amount)));
  return `rgb(${mixed.join(' ')})`;
}
