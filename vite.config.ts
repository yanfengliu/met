import { resolve } from 'node:path';

import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

import { metCacheDir, metPort } from './scripts/met-port.js';

/**
 * Two pages are build inputs: the viewer (`index.html`) and the parts gallery (`parts.html`).
 * `base: './'` keeps every asset URL relative, so the built site works from any path.
 * The dev and preview servers listen on this worktree's `MET_PORT` and fail rather than move to another port, so a client never reaches a server of another worktree.
 * The server on a port keeps its cache in that port's own folder (`metCacheDir`), not in Vite's `node_modules/.vite`, which every other Vite server in the checkout shares and may replace.
 * `three` alone minifies to about 520 kB, so the default 500 kB chunk warning would fire on every build; the limit is 1 MB, and a chunk over it is app code worth splitting.
 * The server the browser tests start (`MET_E2E=1`, from playwright.config.ts) takes no WebSocket (`server.ws: false`) and serves its pages without Vite's client
 * (`withoutViteClient`), so that no page opens the live-reload socket, which no test uses: on 2026-12-19 its connection timed out twice, under load, and each
 * time failed a test on the console error it logged (touch-walk.spec, doors.spec). Vite 8's client connects whatever the server is set to: with
 * `server.ws: false` alone it tries and logs that error every time, and with `server.hmr: false` it connects as before. Plain `npm run dev` keeps live reload.
 */
const port = metPort();
const e2e = process.env['MET_E2E'] === '1';
const galleryData = /\/model\/galleries\/(objects-\d+|samples-(?:wall-)?\d+|placements)\.ts$/;

/** Vite's client, which `devHtmlHook` puts first in every page's head, in the one form it takes. */
const VITE_CLIENT = /<script type="module" src="[^"]*\/@vite\/client"><\/script>/g;

/** Takes Vite's client out of each page it serves, after Vite has put it in. Refuses, naming the page, one that does not hold it once. */
function withoutViteClient(): Plugin {
  return {
    name: 'e2e-without-vite-client',
    apply: 'serve',
    transformIndexHtml: {
      order: 'post',
      handler(html, { path }) {
        const found = html.match(VITE_CLIENT)?.length ?? 0;
        if (found !== 1) throw new Error(`vite.config.ts: ${path} holds Vite's client ${String(found)} times, not once; a browser test's page would open the live-reload socket.`);
        return html.replace(VITE_CLIENT, '');
      },
    },
  };
}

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
  }, ...(e2e ? [withoutViteClient()] : [])],
  server: { host: '127.0.0.1', port, strictPort: true, ...(e2e ? { ws: false as const } : {}) },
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
