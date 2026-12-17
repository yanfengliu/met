import { resolve } from 'node:path';

import { defineConfig } from 'vite';

import { metCacheDir, metPort } from './scripts/met-port.js';

/**
 * Two pages are build inputs: the viewer (`index.html`) and the parts gallery (`parts.html`).
 * `base: './'` keeps every asset URL relative, so the built site works from any path.
 * The dev and preview servers listen on this worktree's `MET_PORT` and fail rather than move to another port, so a client never reaches a server of another worktree.
 * The server on a port keeps its cache in that port's own folder (`metCacheDir`), not in Vite's `node_modules/.vite`, which every other Vite server in the checkout shares and may replace.
 * `three` alone minifies to about 520 kB, so the default 500 kB chunk warning would fire on every build; the limit is 1 MB, and a chunk over it is app code worth splitting.
 */
const port = metPort();
const galleryData = /\/model\/galleries\/(objects-\d+|samples-(?:wall-)?\d+|placements)\.ts$/;

export default defineConfig({
  base: './',
  cacheDir: metCacheDir(import.meta.dirname, port),
  // An inline source map duplicates the literal data in each response. Keep maps for the executable modules.
  plugins: [{
    name: 'generated-gallery-data',
    apply: 'serve',
    enforce: 'post',
    transform(code, id) {
      if (galleryData.test(id)) return { code, map: { mappings: '' } };
    },
  }],
  server: { host: '127.0.0.1', port, strictPort: true },
  preview: { host: '127.0.0.1', port, strictPort: true },
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        parts: resolve(import.meta.dirname, 'parts.html'),
      },
      // Keep the generated catalogue and colour grids independently cacheable across changes to the viewer.
      output: {
        codeSplitting: {
          groups: [{
            debugName: 'gallery-data',
            name: (id) => galleryData.exec(id)?.[1] ?? null,
          }],
        },
      },
    },
  },
});
