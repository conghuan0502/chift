import { gsap } from '@/lib/gsap';

/** Cards lean towards the pointer. The first child of each card is the part that moves. */
export function tiltOnHover(cards: HTMLElement[]) {
  const cleanups = cards.map((card) => {
    const face = card.firstElementChild as HTMLElement;
    gsap.set(face, { transformPerspective: 1100 });
    const turnX = gsap.quickTo(face, 'rotationX', { duration: 0.5 });
    const turnY = gsap.quickTo(face, 'rotationY', { duration: 0.5 });
    const lift = gsap.quickTo(face, 'z', { duration: 0.5 });

    const onMove = (event: PointerEvent) => {
      const box = card.getBoundingClientRect();
      turnX(-((event.clientY - box.top) / box.height - 0.5) * 11);
      turnY(((event.clientX - box.left) / box.width - 0.5) * 13);
      lift(34);
    };
    const onLeave = () => {
      turnX(0);
      turnY(0);
      lift(0);
    };
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerleave', onLeave);
    return () => {
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerleave', onLeave);
    };
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}
