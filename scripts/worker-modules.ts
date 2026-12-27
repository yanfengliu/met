import { isAbsolute, resolve } from 'node:path';

import { build, normalizePath } from 'vite';
import type { Plugin } from 'vite';

/**
 * A module worker loads its own copy of every import. With eight helpers, the hundreds of separate requests each made under the dev server
 * kept them waiting until the main thread had made the whole museum. Give each worker one module, as the production build already does.
 * Leave the main page and direct imports alone. Vite caches a transform until any of its inputs changes (including files watched below).
 */
export function workerModules(root: string, cacheDir: string): Plugin {
  const names = ['viewer/detail', 'planting/grow', 'life/cast/factory'];
  const entries = new Set(names.map((name) => normalizePath(resolve(root, 'src', name + '-worker.ts'))));
  return {
    name: 'museum-workers',
    apply: 'serve',
    enforce: 'pre',
    configureServer(server) {
      server.httpServer?.once('listening', () => {
        for (const name of names) void server.environments.client.warmupRequest('/src/' + name + '-worker.ts?worker_file&type=module');
      });
    },
    async load(id) {
      const [file = '', query] = id.split('?');
      if (!entries.has(file)) return;
      const search = new URLSearchParams(query);
      if (!search.has('worker_file') || search.get('type') !== 'module') return;
      const built = await build({
        root, configFile: false, publicDir: false, envDir: false, cacheDir, logLevel: 'error', mode: 'development',
        build: {
          write: false, minify: false, target: 'esnext',
          lib: { entry: file, formats: ['es'], fileName: () => 'worker.js' },
          rolldownOptions: { output: { codeSplitting: false } },
        },
      });
      const result = Array.isArray(built) ? built[0] : built;
      if (!result || !('output' in result) || result.output.length !== 1 || !result.output[0].isEntry) throw new Error('Expected one self-contained worker for ' + file);
      const worker = result.output[0];
      for (const input of worker.moduleIds) {
        if (isAbsolute(input) && normalizePath(input) !== file) this.addWatchFile(normalizePath(input));
      }
      return { code: worker.code, map: { mappings: '' } };
    },
  };
}
