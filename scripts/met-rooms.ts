/**
 * npm run met-rooms. Works out the galleries' rooms from the floor map and the building without them, through Vite's TS loader as ./met-place.ts does, and
 * replaces src/model/galleries/room-plan.ts after the full run. No listener, browser or network. Then npm run met-place hangs the rooms again.
 */
import { renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createServer } from 'vite';

import type { generate } from './met-rooms-run.js';

const out = resolve(import.meta.dirname, '../src/model/galleries/room-plan.ts');
const server = await createServer({ configFile: false, cacheDir: resolve(import.meta.dirname, '../node_modules/.vite-met/rooms'), appType: 'custom', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const run = await server.ssrLoadModule('/scripts/met-rooms-run.ts') as { generate: typeof generate };
  const source = run.generate((line) => { console.log(line); });
  writeFileSync(out + '.tmp', source);
  renameSync(out + '.tmp', out);
} finally {
  await server.close();
}
