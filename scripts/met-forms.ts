/**
 * npm run met-forms: writes the tables the galleries' works are built from (scripts/forms/run.ts). Vite's loader reads the same modules as the page; no
 * listener and no browser. The files are replaced after the full run.
 */
import { renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createServer } from 'vite';

import type { generate } from './forms/run.js';

const folder = resolve(import.meta.dirname, '../src/model/galleries/forms');
const server = await createServer({ configFile: false, cacheDir: resolve(import.meta.dirname, '../node_modules/.vite-met/forms'), appType: 'custom', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const run = await server.ssrLoadModule('/scripts/forms/run.ts') as { generate: typeof generate };
  const files = Object.entries(run.generate((line) => { console.log(line); }));
  for (const [name, text] of files) writeFileSync(resolve(folder, name + '.tmp'), text);
  for (const [name] of files) renameSync(resolve(folder, name + '.tmp'), resolve(folder, name));
} finally {
  await server.close();
}
