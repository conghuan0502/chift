const nextFrame = () => new Promise(requestAnimationFrame);

/** Resolves when the opening can move without anything popping in: its fonts are here and its pictures are decoded. */
export async function heroReady(isWaiting: () => boolean) {
  const pictures = [...document.querySelectorAll<SVGImageElement>('[data-pile] image')];
  // Card photos get their address once they know how large they are shown.
  while (isWaiting() && !pictures.every((picture) => picture.href.baseVal)) await nextFrame();
  const addresses = new Set(pictures.map((picture) => picture.href.baseVal));
  await Promise.allSettled([
    document.fonts.ready,
    ...[...addresses].map((address) => {
      const image = new Image();
      image.src = address;
      return image.decode();
    }),
  ]);
}
