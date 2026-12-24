/**
 * The helpers' head start: the page's first import (src/main.ts), so that its workers load while the page's other modules run and WebGL starts, and are there when
 * the model's build has something for them. It imports nothing that takes time.
 */
import type { Grown } from '../planting/grow.js';
import { growApart, SHARE_NAMES } from '../planting/shares.js';
import type { Helper } from './helpers.js';

/** Workers that help while the page starts: a quarter of the machine's threads, within these bounds. A machine needs a thread for each beside the page's own. */
const HELPERS = { least: 4, most: 8 } as const;
export const helpersOn = (threads: number): number => (threads <= HELPERS.least ? 0 : Math.min(HELPERS.most, Math.max(HELPERS.least, Math.floor(threads / 4))));

const waiting: Helper[] = [];

/** Vite finds this very expression, as in ./detail-builds.ts, and builds one chunk for both. */
function begin(): Helper {
  return new Worker(new URL('./detail-worker.ts', import.meta.url), { type: 'module', name: 'met-helper' }) as unknown as Helper;
}

export const helpersHere = typeof Worker === 'undefined' ? 0 : helpersOn(navigator.hardwareConcurrency);
try {
  for (let i = 0; i < helpersHere; i += 1) waiting.push(begin());
} catch {
  // The page's own thread does the work (./helpers.ts).
}

/** A helper that is loading already, or, when all are taken, a new one. */
export const helper = (): Helper => waiting.shift() ?? begin();

/**
 * What the surroundings are made of (src/planting/grow.ts), grown from here on by workers of their own, which takes them about as long as the model's build. One
 * does it all where there are few cores. Undefined where none can: the page then grows it when it needs it (./avenue.ts).
 */
export const grown: Promise<Grown | undefined> = typeof Worker === 'undefined' || navigator.hardwareConcurrency < 2 ? Promise.resolve(undefined)
  : growApart(helpersHere === 0 ? 1 : SHARE_NAMES.length, (name) => new Worker(new URL('../planting/grow-worker.ts', import.meta.url), { type: 'module', name })).catch((error: unknown) => {
    console.warn("The surroundings grow on the page's own thread.", error);
    return undefined;
  });
