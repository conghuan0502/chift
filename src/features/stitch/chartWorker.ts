import { chartFromInk, type Ink } from './chart';
import { trimGrid } from './grid';

/** Thinning letters takes long enough to hold up the page, so it is done here. */
self.onmessage = ({ data: { id, ink } }: MessageEvent<{ id: number; ink: Ink }>) => {
  self.postMessage({ id, grid: trimGrid(chartFromInk(ink)) });
};
