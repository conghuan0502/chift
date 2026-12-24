'use client';

import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { sizedUrl, widthFor } from './imageSizes';

export interface Sizing {
  /** Fetch it straight away, instead of when it comes near the screen. */
  eager?: boolean;
  /** How many times larger than its place on the page it can be shown. */
  zoom?: number;
}

const outermost = (node: SVGElement) => {
  let svg = node.ownerSVGElement;
  while (svg?.ownerSVGElement) svg = svg.ownerSVGElement;
  return svg;
};

type SizedImageProps = Omit<ComponentProps<'image'>, 'href' | 'width'> & {
  href: string;
  /** In units of the outermost drawing. */
  width: number;
  /** Width of the whole picture, when only the middle of it is shown. */
  wholeWidth?: number;
  sizing: Sizing;
};

/** A picture inside a drawing, in the size it is shown at. SVG has no srcset and no lazy loading of its own. */
export function SizedImage({ href, width, wholeWidth = width, sizing: { eager = false, zoom = 1 }, ...props }: SizedImageProps) {
  const image = useRef<SVGImageElement>(null);
  const [pixels, setPixels] = useState(0);

  useEffect(() => {
    const svg = image.current && outermost(image.current);
    if (!svg) return;
    // The layout size, so a card that is still flying in or turned counts in full. It never goes back to a smaller file.
    const resize = new ResizeObserver(() => {
      const shown = (svg.clientWidth * wholeWidth * zoom) / svg.viewBox.baseVal.width;
      if (shown) setPixels((was) => Math.max(was, widthFor(shown * window.devicePixelRatio)));
    });
    if (eager) {
      resize.observe(svg);
      return () => resize.disconnect();
    }
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        near.disconnect();
        resize.observe(svg);
      },
      { rootMargin: '600px' },
    );
    near.observe(svg);
    return () => {
      near.disconnect();
      resize.disconnect();
    };
  }, [wholeWidth, eager, zoom]);

  return <image ref={image} href={pixels ? sizedUrl(href, pixels) : undefined} width={width} {...props} />;
}
