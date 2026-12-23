const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));

function share(words: string[], lines: number): string[] {
  if (lines <= 1 || words.length <= 1) return [words.join(' ')];
  // Every place for the first break, with the rest shared out as evenly as it can be.
  const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), ...share(words.slice(i + 1), lines - 1)]);
  return options.reduce((best, option) => (longest(option) < longest(best) ? option : best));
}

/** Breaks text at its spaces into lines of about the same length. Fewer lines when there are not enough words. */
export const breakInto = (text: string, lines: number): string => share(text.split(/\s+/).filter(Boolean), lines).join('\n');
