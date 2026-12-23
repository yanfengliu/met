/**
 * The helpers' head start: the page's first import (src/main.ts), so that its workers load while the page's other modules run and WebGL starts, and are there when
 * the model's build has something for them. It imports nothing that takes time.
 */
import type { Helper } from './helpers.js';

/** Workers that help while the page starts. A machine needs a core for each beside the page's own. */
export const HELPERS = 4;

const waiting: Helper[] = [];

/** Vite finds this very expression, as in ./detail-builds.ts, and builds one chunk for both. */
function begin(): Helper {
  return new Worker(new URL('./detail-worker.ts', import.meta.url), { type: 'module', name: 'met-helper' }) as unknown as Helper;
}

export const helpersHere = typeof Worker === 'undefined' || navigator.hardwareConcurrency <= HELPERS ? 0 : HELPERS;
try {
  for (let i = 0; i < helpersHere; i += 1) waiting.push(begin());
} catch {
  // The page's own thread does the work (./helpers.ts).
}

/** A helper that is loading already, or, when all are taken, a new one. */
export const helper = (): Helper => waiting.shift() ?? begin();
