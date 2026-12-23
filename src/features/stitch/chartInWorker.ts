import { chartFromInk, type Ink } from './chart';
import { trimGrid } from './grid';
import type { Grid } from './types';

interface Job {
  ink: Ink;
  resolve: (grid: Grid | null) => void;
  reject: (reason: unknown) => void;
}

const jobs = new Map<number, Job>();
let lastId = 0;
/** Undefined until it is needed, and null when the browser cannot run it. */
let worker: Worker | null | undefined;

function finishHere({ ink, resolve, reject }: Job) {
  try {
    resolve(trimGrid(chartFromInk(ink)));
  } catch (reason) {
    reject(reason);
  }
}

function start() {
  try {
    const started = new Worker(new URL('./chartWorker.ts', import.meta.url), { type: 'module' });
    started.onmessage = ({ data }: MessageEvent<{ id: number; grid: Grid | null }>) => {
      jobs.get(data.id)?.resolve(data.grid);
      jobs.delete(data.id);
    };
    // Slower on the page itself, but the words still get their stitches.
    started.onerror = () => {
      started.terminate();
      worker = null;
      const waiting = [...jobs.values()];
      jobs.clear();
      waiting.forEach(finishHere);
    };
    return started;
  } catch {
    return null;
  }
}

/** The chart for drawn letters, worked out beside the page so typing and scrolling go on. */
export function chartInWorker(ink: Ink): Promise<Grid | null> {
  return new Promise((resolve, reject) => {
    const job = { ink, resolve, reject };
    if (worker === undefined) worker = start();
    if (!worker) {
      finishHere(job);
      return;
    }
    const id = ++lastId;
    jobs.set(id, job);
    worker.postMessage({ id, ink });
  });
}
