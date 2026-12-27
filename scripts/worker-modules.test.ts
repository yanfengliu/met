/**
 * A dev worker gets a single module and reloads after an imported file changes. Run Vite's real transforms without a listener or a file watcher.
 * Here the edit is signalled directly. The browser's helpers, worker imports and same-origin traffic run in tests/e2e/.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { createServer, normalizePath } from 'vite';
import type { ViteDevServer } from 'vite';
import { expect, it } from 'vitest';

import { workerModules } from './worker-modules.js';

it('serves a bundled worker, follows its imports on edit and keeps ordinary source requests separate', async () => {
  // A system temp path can contain '#', which Vite takes as the start of a URL fragment.
  const scratch = resolve(import.meta.dirname, '../tmp');
  mkdirSync(scratch, { recursive: true });
  const root = mkdtempSync(join(scratch, 'met-worker-'));
  const cacheDir = join(root, 'cache');
  let server: ViteDevServer | undefined;
  try {
    mkdirSync(join(root, 'src/viewer'), { recursive: true });
    const worker = '/src/viewer/detail-worker.ts';
    const input = join(root, 'src/viewer/piece.ts');
    writeFileSync(join(root, worker), "import { piece } from './piece.js'; self.postMessage(piece);");
    writeFileSync(input, "export const piece = 'first-stone';");
    server = await createServer({
      configFile: false, root, cacheDir, publicDir: false, envDir: false, logLevel: 'error',
      server: { middlewareMode: true, watch: null, ws: false },
      optimizeDeps: { noDiscovery: true },
      plugins: [workerModules(root, cacheDir)],
    });
    const { client } = server.environments;
    const request = worker + '?worker_file&type=module';
    expect((await client.transformRequest(worker))?.code).toContain('/src/viewer/piece.ts');
    const first = (await client.transformRequest(request))?.code;
    expect(first).toContain('first-stone');
    expect(first).not.toContain('from "/src/viewer/piece.ts"');
    writeFileSync(input, "export const piece = 'next-stone';");
    client.moduleGraph.onFileChange(normalizePath(input));
    const next = (await client.transformRequest(request))?.code;
    expect(next).toContain('next-stone');
    expect(next).not.toContain('first-stone');
  } finally {
    try { await server?.close(); }
    finally { rmSync(root, { recursive: true, force: true }); }
  }
});
