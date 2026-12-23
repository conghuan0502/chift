import { gsap } from '@/lib/gsap';

/** How a letter moves, by the kind of word it is in. */
const LETTER_MOVES: Record<string, (glyph: Element) => gsap.core.Animation> = {
  // Tugged up like a loose stitch, then it springs back.
  pull: (glyph) =>
    gsap
      .timeline()
      .to(glyph, { yPercent: -13, rotation: () => gsap.utils.random(-7, 7), color: '#cb2030', duration: 0.18, ease: 'power2.out' })
      .to(glyph, { yPercent: 0, rotation: 0, duration: 1.1, ease: 'elastic.out(1.1, 0.35)' })
      .to(glyph, { color: 'inherit', duration: 0.5, clearProps: 'color' }, '<0.3'),
  flip: (glyph) => gsap.fromTo(glyph, { rotationY: 0 }, { rotationY: 360, transformPerspective: 600, duration: 0.95, ease: 'power2.inOut' }),
};

const running = new WeakMap<Element, gsap.core.Animation>();

/** Lets one [data-letter] make its move, unless it is still busy with the last one. */
export function moveLetter(letter: Element | null) {
  const glyph = letter?.firstElementChild;
  const move = LETTER_MOVES[letter?.closest<HTMLElement>('[data-word]')?.dataset.word ?? ''];
  if (glyph && move && !running.get(glyph)?.isActive()) running.set(glyph, move(glyph));
}

/** Letters answer the pointer. */
export function playLetters(root: HTMLElement) {
  const onOver = (event: PointerEvent) => moveLetter((event.target as Element).closest('[data-letter]'));
  root.addEventListener('pointerover', onOver);
  return () => root.removeEventListener('pointerover', onOver);
}
