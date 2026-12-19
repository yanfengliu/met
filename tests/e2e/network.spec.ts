/**
 * The page fetches nothing from the network but its own origin (docs/design/spec.md, Collection; AGENTS.md non-goals: no runtime network assets): the
 * collection's records and colours are in the bundle (src/model/collection/catalogue.ts), never fetched from The Met's API or images, or from any other
 * host, and never read from the ignored research cache.
 * The viewer is loaded at the finished building, where every collection step stands, and again in a collection space's view, as is parts.html; every
 * request a page makes is recorded from navigation until it is shot-ready and a second later; each must be the page's own origin (or a data: or blob:
 * URL), and none under /research/. Bound: requests made only after that window, or only through input, are not seen.
 * Through input, with an artwork's card shown and its link to metmuseum.org followed, ./labels.spec.ts checks that the page itself asks nothing of
 * metmuseum.org.
 * The dev server's own part: every optimized dependency a page asks for comes from the cache of this run's port (scripts/met-port.ts `metCacheDir`),
 * a folder no other Vite server in the checkout writes. From Vite's shared default one, a server started elsewhere in the checkout with other
 * dependencies took the parts page's away mid-run, twice on 2026-12-17 (docs/learning/gate-proofs.md).
 * And a page opens no WebSocket: the server playwright.config.ts starts takes none and serves its pages without Vite's client (vite.config.ts), whose
 * live-reload socket no test uses. Its connection timed out under load twice on 2026-12-19, and each time failed a test on the console error it logged
 * (touch-walk.spec, doors.spec). Bound: a socket a page opens only after the window, or only through input, is not seen.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { MET_CACHE_FOLDER } from '../../scripts/met-port.js';

/** Every URL a page asks for while it loads `path` and settles, and every WebSocket it opens. */
async function requests(page: Page, path: string): Promise<{ urls: string[]; sockets: string[] }> {
  const urls: string[] = [];
  const sockets: string[] = [];
  page.on('request', (request) => urls.push(request.url()));
  page.on('websocket', (socket) => sockets.push(socket.url()));
  await page.goto(path);
  await page.waitForFunction(() => window.__shotReady === true);
  await page.waitForTimeout(1000);
  return { urls, sockets };
}

for (const path of ['/?shot=1', '/?shot=1&view=int-lehman-galleries', '/parts.html?shot=1']) {
  test(`${path} asks nothing of any host but its own, and nothing of the research cache, and opens no socket`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? '').origin;
    const { urls, sockets } = await requests(page, path);
    expect(urls.length, 'requests recorded').toBeGreaterThan(0);
    expect(sockets, 'WebSockets the page opened (the browser tests’ server serves no Vite client: vite.config.ts)').toEqual([]);
    const foreign = urls.filter((url) => {
      if (url.startsWith('data:') || url.startsWith('blob:')) return false;
      return new URL(url).origin !== origin;
    });
    expect(foreign, `requests to another host than ${origin}`).toEqual([]);
    expect(urls.filter((url) => /metmuseum\.org/i.test(url)), 'requests to a metmuseum.org host').toEqual([]);
    expect(urls.filter((url) => !url.startsWith('data:') && !url.startsWith('blob:') && new URL(url).pathname.startsWith('/research/')), 'requests to the research cache').toEqual([]);
    // Vite's optimized dependencies, wherever a server keeps them under node_modules: all from this port's own folder, and some asked for.
    const own = `/node_modules/${MET_CACHE_FOLDER}/${new URL(origin).port}/deps/`;
    const optimized = urls.filter((url) => !url.startsWith('data:') && !url.startsWith('blob:')).map((url) => new URL(url).pathname).filter((pathname) => /^\/node_modules\/\.vite[^/]*\//.test(pathname));
    expect(optimized.length, 'optimized dependencies asked for').toBeGreaterThan(0);
    expect(optimized.filter((pathname) => !pathname.startsWith(own)), `optimized dependencies from another folder than ${own}`).toEqual([]);
  });
}
