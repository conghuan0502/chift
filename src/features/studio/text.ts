/** Splits a line at the space closest to its middle. Text without one, or with its own breaks, is left alone. */
export function breakInMiddle(text: string): string {
  if (text.includes('\n')) return text;
  const middle = (text.length - 1) / 2;
  const spaces = [...text.matchAll(/ /g)].map((match) => match.index);
  if (!spaces.length) return text;
  const at = spaces.reduce((best, i) => (Math.abs(i - middle) < Math.abs(best - middle) ? i : best));
  return `${text.slice(0, at)}\n${text.slice(at + 1)}`;
}
