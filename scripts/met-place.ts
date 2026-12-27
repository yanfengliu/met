/**
 * npm run met-place [-- <gallery> ...]. Use Vite's TS loader for the same model modules as the page. No listener or browser.
 * Build without the new displays, lay out the recorded objects, then replace the file after the full run.
 */
import { renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createServer } from 'vite';

import type { generate } from './met-place-run.js';

const out = resolve(import.meta.dirname, '../src/model/galleries/placements.ts');
const server = await createServer({ configFile: false, cacheDir: resolve(import.meta.dirname, '../node_modules/.vite-met/place'), appType: 'custom', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const run = await server.ssrLoadModule('/scripts/met-place-run.ts') as { generate: typeof generate };
  const source = run.generate(new Set(process.argv.slice(2)));
  writeFileSync(out + '.tmp', source);
  renameSync(out + '.tmp', out);
} finally {
  await server.close();
}
