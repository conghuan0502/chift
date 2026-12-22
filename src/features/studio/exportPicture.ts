const PIXELS_PER_MM = 10;

async function toDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The picture could not be drawn.'));
    image.src = src;
  });
}

/** Draws the card as a PNG. Parts marked data-ui, such as handles, are left out. */
export async function drawPicture(svg: SVGSVGElement, card: { width: number; height: number }): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelectorAll('[data-ui]').forEach((node) => node.remove());
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('viewBox', `0 0 ${card.width} ${card.height}`);
  copy.setAttribute('width', String(card.width * PIXELS_PER_MM));
  copy.setAttribute('height', String(card.height * PIXELS_PER_MM));
  copy.removeAttribute('class');

  // An SVG used as an image cannot load other files.
  await Promise.all(
    [...copy.querySelectorAll('image')].map(async (image) => {
      const href = image.getAttribute('href');
      if (href && !href.startsWith('data:')) image.setAttribute('href', await toDataUrl(href));
    }),
  );

  const markup = new XMLSerializer().serializeToString(copy);
  const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);
  const canvas = document.createElement('canvas');
  canvas.width = card.width * PIXELS_PER_MM;
  canvas.height = card.height * PIXELS_PER_MM;
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The picture could not be made.');
  return blob;
}

export function downloadFile(url: string, name: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
}
