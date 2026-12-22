/** A repeatable 12 second sculpture visit. npm run sculpture builds the site and makes
 * a silent WebM, frame stills, trajectories and real-time performance readings.
 * --pool follows the two garden bronzes along the edge of the water.
 * --quick skips film encoding, profiling and the two control runs.
 * --build-dir= and --out= allow the same visit against a preserved production build. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { createServer, preview } from 'vite';
import type * as Film from './entrance-film.js';

const { player, webm, videoFrame } = await import(new URL('./entrance-film.ts', import.meta.url).href) as typeof Film;
const option = (name: string, fallback: string): string =>
  process.argv.find(v => v.startsWith(name + '='))?.slice(name.length + 1) ?? fallback;
const quick = process.argv.includes('--quick');
const draft = process.argv.includes('--dev');
const pool = process.argv.includes('--pool');
const filmName = pool ? 'fountains' : 'sculpture';
const directory = resolve(option('--out', 'output/' + filmName + (quick ? '-draft' : '')));
const port = Number(process.env['MET_PORT'] ?? 5310);
const origin = 'http://127.0.0.1:' + String(port) + '/';
const viewport = { width: 1600, height: 900 }, fps = 30, seconds = 12;
const phaseMs = Number(option('--phase-ms', '0'));
assert.ok(phaseMs >= 0 && phaseMs < 1000 / 120);
const seed = Number(option('--seed', '81541'));
assert.ok(Number.isSafeInteger(seed));
const azimuth = ((Math.imul(seed, 1664525) + 1013904223) >>> 0) * (1.98 / 4294967296) - .99;
const cameras = pool ? {
  frogs: [66.92, 5.71, -115.54, 64.5, 5.07, -115.54],
  duck: [66.34, 5.742, -116.245, 64.5, 5.308, -116.86],
  splash: [65.59, 4.64, -113.744, 65.176, 4.444, -114.04],
  side: [66.48, 5.492, -113.09 + azimuth, 64.36, 5.03, -115.39],
} : {
  ruth: [86.23, 5.11, -118.69, 88.15, 4.786, -118.31],
  amazon: [-59.67, 5.71, -16.16, -60.16, 5.909, -19.50],
  detail: [-60.313, 6.231, -18.534, -60.21, 6.102, -19.409],
  side: [-60.15 - Math.sin(azimuth) * 2, 5.87, -19.50 + Math.cos(azimuth) * 2, -60.17, 6.44, -19.50],
};
const query = pool ? 'walk=1&spawn=67.64,4.11,-114.11,64.5,4.84,-114.11'
  : 'walk=1&spawn=81.95,4.11,-118.75,88.15,5.39,-118.31';
const visit = 'gallery-153', cut = 6;
const events = pool ? [
  [.4, 'down', 'w'], [1, 'up', 'w'], [4.8, 'down', 'd'], [6.2, 'up', 'd'],
  [9.4, 'down', 's'], [10.2, 'up', 's'], [10.2, 'down', 'a'], [10.9, 'up', 'a'],
] as const : [
  [.4, 'down', 'w'], [2.7, 'up', 'w'], [4.2, 'down', 'd'], [4.6, 'up', 'd'],
  [6.5, 'down', 'w'], [7.5, 'up', 'w'], [9.6, 'down', 'a'], [10, 'up', 'a'],
  [10.8, 'down', 's'], [11.4, 'up', 's'],
] as const;
// Cubic easing between actual drags. Pan from the sheaf to Ruth's head and
// step to her left. In 153 look up along the chiton and turn around the elbow.
const drags = pool ? [
  [1.2, 2.6, 800, 351, 800, 496], [3.3, 4.4, 800, 510, 800, 391],
  [6.4, 7.5, 800, 563, 800, 371], [7.9, 9.2, 800, 340, 800, 516],
  [10.9, 11.7, 800, 460, 800, 416],
] as const : [
  [1.5, 2.9, 800, 355, 800, 518], [3.1, 4, 800, 552, 800, 390],
  [4.2, 5.4, 960, 449, 609, 526], [6.8, 7.8, 800, 514, 800, 398],
  [8.3, 9.5, 808, 640, 807, 349], [9.6, 10.4, 511, 471, 916, 516],
  [10.6, 11.7, 800, 263, 800, 614],
] as const;
const stills = pool ? [0, 31, 56, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 118, 144, 160, 174, 190, 224, 264, 272, 300, 330, 359]
  : [0, 36, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 69, 93, 121, 163, 179, 180, 181, 209, 241, 286, 316, 354];
const frame = (k: number): string => 'frame-' + String(k).padStart(3, '0') + '.png';
const record = (name: string, value: unknown): void => {
  writeFileSync(join(directory, name + '.json'), JSON.stringify(value, null, 1));
};

interface Shot {
  eye: readonly [number, number, number];
  look: readonly [number, number, number];
  fov: number;
  grounded: boolean;
  label: string | null;
  drawn: number;
  wanted: number;
  triangles: number;
  bytes: number;
  water: number | null;
}
interface Clock {
  paused: boolean;
  step: (dt: number) => void;
  read: () => Shot;
}
type Host = Window & typeof globalThis & { museumClock: Clock };

/** Run only the display callbacks requested by the application. The model
 * keeps its own 120 Hz physics. Loading a page resets the clock and all state. */
async function controls(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = () => {
      setTimeout(() => { document.dispatchEvent(new Event('pointerlockerror')); }, 0);
      return Promise.reject(new DOMException('Use the unlocked drag', 'NotSupportedError'));
    };
    const native = requestAnimationFrame.bind(window), cancel = cancelAnimationFrame.bind(window);
    const waiting = new Map<number, FrameRequestCallback>();
    let time = 0, id = -1, previous = -1;
    const clock: Clock = {
      paused: false,
      step(dt) {
        const jobs = [...waiting.values()];
        if (jobs.length === 0) throw new Error('The viewer stopped requesting frames');
        waiting.clear();
        time += dt;
        for (const fn of jobs) fn(time);
      },
      read() {
        const met = window.__met, walk = met?.walk;
        if (!met || !walk?.eye || !walk.look || walk.pointerLocked) throw new Error('Expected the unlocked walk');
        const { drawn, wanted, triangles, bytes, failed } = met.detail;
        if (failed) throw new Error('The detail builder failed');
        return { eye: walk.eye, look: walk.look, fov: met.camera.fov, grounded: walk.onGround,
          label: met.label?.id ?? null, drawn, wanted, triangles, bytes, water: met.water?.visible ? met.water.time : null };
      },
    };
    (window as Host).museumClock = clock;
    window.requestAnimationFrame = fn => {
      if (clock.paused) { waiting.set(id, fn); return id--; }
      return native(now => {
        // Start on a whole physics tick. A real loading interval can leave a
        // random fraction of a step in the interpolated eye on each reset.
        if (now !== previous) time += 1000 / 60;
        previous = now;
        const walk = window.__met?.walk;
        if (window.__shotReady && walk?.mode === 'walk' && !walk.preparing) clock.paused = true;
        fn(time);
      });
    };
    window.cancelAnimationFrame = k => { if (k < 0) waiting.delete(k); else cancel(k); };
  });
}

async function start(page: Page, params: string): Promise<void> {
  await page.goto(origin + '?' + params);
  await page.waitForFunction(() => (window as Host).museumClock.paused, undefined, { polling: 40, timeout: 90000 });
}

/** Keep simulated time still during loading. Streaming responsiveness is
 * measured separately, with normal rAF and no waiting or screenshots. */
async function settled(page: Page): Promise<Shot> {
  await page.waitForFunction(() => {
    (window as Host).museumClock.step(0);
    const met = window.__met;
    return met && (met.detail.failed > 0 || (!met.walk.preparing && met.detail.drawn === met.detail.wanted));
  }, undefined, { polling: 32 });
  return page.evaluate(() => (window as Host).museumClock.read());
}

async function selectGallery(page: Page): Promise<boolean> {
  // Early comparison builds predate the two menu entries. Use the identical
  // spawn after the cut in those builds, recording the difference in the log.
  if (!await page.getByTestId('gallery-picker').locator('option[value="gallery-153"]').count()) {
    await start(page, 'walk=1&spawn=-86.48,4.11,-17.79,-85.99,5.909,-14.45');
    return false;
  }
  const button = await page.getByTestId('view-menu-button').boundingBox();
  assert.ok(button);
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
  await page.getByTestId('gallery-picker').selectOption(visit, { force: true });
  await page.evaluate(() => { (window as Host).museumClock.step(0); });
  assert.equal(await page.evaluate(() => window.__met?.view), visit);
  await page.keyboard.press('f');
  await settled(page);
  assert.equal(await page.evaluate(() => window.__met?.walk.spawn), visit);
  return true;
}

async function drag(page: Page, i: number, hz: number): Promise<void> {
  for (const [start, end, x, y, x2, y2] of drags) {
    const a = Math.round(start * hz), b = Math.round(end * hz);
    if (i < a || i > b) continue;
    const u = (i - a) / (b - a), t = u * u * (3 - 2 * u);
    await page.mouse.move(x + Math.round((x2 - x) * t), y + Math.round((y2 - y) * t));
    if (i === a) await page.mouse.down();
    if (i === b) await page.mouse.up();
  }
}

async function capture(page: Page, file: string): Promise<void> {
  const png = await page.evaluate(() => document.querySelector('canvas')?.toDataURL().split(',')[1]);
  assert.ok(png);
  writeFileSync(join(directory, file), Buffer.from(png, 'base64'));
}

async function replay(page: Page, hz: number, shorter: boolean, film: boolean): Promise<Shot[]> {
  await start(page, query);
  if (phaseMs) await page.evaluate(dt => { (window as Host).museumClock.step(dt); }, phaseMs);
  const initial = await settled(page);
  assert.deepEqual(await settled(page), initial);
  const samples: Shot[] = [], frames: Buffer[] = [];
  let menu = false;
  const inputs = events.map(([t, action, k]) => [shorter && t === (pool ? 1 : 2.7) ? (pool ? .8 : 2.4) : t, action, k] as const);
  for (let i = 0; i < seconds * hz; i++) {
    if (!pool && i === cut * hz) {
      menu = await selectGallery(page);
      if (phaseMs) await page.evaluate(dt => { (window as Host).museumClock.step(dt); }, phaseMs);
      await settled(page);
    }
    await drag(page, i, hz);
    for (const [at, action, key] of inputs) if (i === Math.round(at * hz)) await page.keyboard[action](key);
    let s = await page.evaluate(dt => {
      const clock = (window as Host).museumClock;
      clock.step(dt);
      return clock.read();
    }, 1000 / hz);
    if (s.wanted > s.drawn) s = await settled(page);
    samples.push(s);
    if (film && i % (hz / fps) === 0) {
      const k = i * fps / hz;
      if (!quick) frames.push(videoFrame(await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) throw new Error('No canvas');
        return canvas.toDataURL('image/webp', .95);
      })));
      if (stills.includes(k)) await capture(page, frame(k));
    }
  }
  if (frames.length) writeFileSync(join(directory, filmName + '.webm'), webm(frames, viewport.width, viewport.height, fps));
  const firstNear = samples.findIndex(s => s.drawn > 0);
  const summary = { hz, shorter, menu, initial, firstNear, near: samples[3 * hz], across: samples[cut * hz], end: samples.at(-1) };
  record('walk-' + String(hz) + (shorter ? '-short' : ''), { ...summary, inputs, drags, samples });
  console.log(JSON.stringify(summary));
  // The court descends four 150 mm risers. The walking eye eases
  // between treads, then stands on the lower level until the gallery cut.
  assert.ok(samples.every((s, i) => {
    if (!s.grounded || ![...s.eye, ...s.look].every(Number.isFinite)) return false;
    if (pool || i >= cut * hz || s.eye[0] < 82.43) return Math.abs(s.eye[1] - 5.71) < .003;
    if (i >= 3 * hz) return Math.abs(s.eye[1] - 5.11) < .003;
    return s.eye[1] >= 5.107 && s.eye[1] <= 5.713 && s.eye[1] <= (samples[i - 1]?.eye[1] ?? 5.71) + .001;
  }));
  const approach = samples[4 * hz - 1];
  if (pool) {
    assert.ok(approach && Math.abs(initial.eye[0] - approach.eye[0] - (shorter ? .8 : 1.2)) < .02);
    assert.ok(approach.drawn > 0 && (samples[7 * hz]?.drawn ?? 0) > 0);
    if (initial.water !== null) {
      const baseTime = initial.water;
      assert.ok(samples.every((s, j) => s.water !== null && Math.abs(s.water - baseTime - (j + 1) / hz) < .00001));
    }
    return samples;
  }
  assert.ok(approach && Math.abs(Math.hypot(approach.eye[0] - initial.eye[0], approach.eye[2] - initial.eye[2]) - (shorter ? 4 : 4.6)) < .02);
  if (menu) {
    assert.ok(firstNear > 0 && firstNear < 2 * hz);
    assert.equal(approach.drawn, 1);
    assert.equal(samples[cut * hz]?.drawn, 1);
    assert.equal(samples[cut * hz]?.label, '253373');
    assert.ok(samples.slice(2 * hz, cut * hz).some(s => s.label === '11952'));
  }
  return samples;
}

/** Walk in the live viewer at native refresh. Collect intervals only when a
 * newly rendered frame has moved. No readbacks or stepping inside the run. */
async function timing(page: Page) {
  await page.goto(origin + '?' + query);
  await page.waitForFunction(() => window.__shotReady && !window.__met?.walk.preparing, undefined, { timeout: 90000 });
  const forward = pool ? 'd' : 'w', reverse = pool ? 'a' : 's';
  await page.keyboard.down(forward);
  try {
    const take = async (count: number, warm: number) => page.evaluate(async ({ count, warm }) => {
      const canvas = document.querySelector('canvas');
      const gl = canvas?.getContext('webgl2'), met = window.__met;
      if (!gl || !met) throw new Error('No renderer');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const device = String(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
      const tick = (): Promise<number> => new Promise(resolveFrame => requestAnimationFrame(resolveFrame));
      for (let i = 0; i < warm; i++) await tick();
      const intervals: number[] = [], streamed: number[] = [];
      let requestedAt: number | null = null, firstDrawMs: number | null = null;
      let last = met.perf.lastDrawn;
      const start = last.camera, first = last.frame;
      let time = await tick(), misses = 0, peak = 0;
      for (let i = 0; i < count; i++) {
        const now = await tick();
        const sample = met.perf.lastDrawn, detail = met.detail;
        if (sample.frame > last.frame && Math.hypot(sample.camera[0] - last.camera[0], sample.camera[2] - last.camera[2]) > .001) {
          intervals.push(now - time);
          if (detail.wanted > detail.drawn) misses++;
          if (detail.wanted) requestedAt ??= now;
          if (detail.drawn && requestedAt !== null) firstDrawMs ??= now - requestedAt;
          streamed.push(detail.triangles);
          peak = Math.max(peak, detail.bytes);
        }
        last = sample;
        time = now;
      }
      return { device, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], distance: Math.hypot(last.camera[0] - start[0], last.camera[2] - start[2]),
        rendered: last.frame - first, moving: intervals.length, ready: met.perf.readyMs, build: met.perf.buildMs,
        work: met.walk.frameMs, misses, firstDrawMs, peak, intervals, streamed };
    }, { count, warm });
    const live = await take(218, 32);
    if (live.moving < 150) {
      await page.keyboard.up(forward);
      await page.keyboard.down(reverse);
      const back = await take(184, 10);
      live.intervals.push(...back.intervals);
      live.streamed.push(...back.streamed);
      live.rendered += back.rendered;
      live.moving += back.moving;
      live.distance += back.distance;
      live.misses += back.misses;
      live.peak = Math.max(back.peak, live.peak);
      live.firstDrawMs ??= back.firstDrawMs;
    }
    assert.ok(live.moving >= 150 && live.distance > 1);
    const sorted = [...live.intervals].sort((a, b) => a - b);
    // Includes forced shadow redraw and readPixels, not an isolated GPU time.
    const synchronizedMs = await page.evaluate(() => window.__met?.benchmark(12));
    return { ...live, median: sorted[Math.ceil(live.moving * .5) - 1], p95: sorted[Math.ceil(live.moving * .95) - 1], synchronizedMs };
  } finally {
    await page.keyboard.up(forward);
    await page.keyboard.up(reverse);
  }
}

function compare(fast: readonly Shot[], slow: readonly Shot[], changed: readonly Shot[]) {
  const distance = (s: Shot, b: Shot | undefined): number => {
    if (!b) throw new Error('Missing walk sample');
    return Math.hypot(s.eye[0] - b.eye[0], s.eye[1] - b.eye[1], s.eye[2] - b.eye[2]);
  };
  const drift = Math.max(...slow.map((s, i) => distance(s, fast[2 * i + 1])));
  const delta = slow.map((s, i) => distance(s, changed[i]));
  const before = Math.max(...delta.slice(0, pool ? 24 : 72)), after = Math.max(...delta.slice(180));
  const difference = delta[116] ?? 0;
  console.log({ drift, before, difference, after });
  if (pool) {
    assert.ok(drift < .001 && before < .000001);
    assert.ok(Math.abs(difference - .4) < .00001 && Math.abs(after - .4) < .00001);
    return { drift, before, difference, after };
  }
  // A cubic mouse drag sampled once per display interval can rotate the
  // strafe vector slightly. The reset and pre-change traces should coincide.
  assert.ok(drift < .006 && before < .000001 && after < .000001);
  assert.ok(Math.abs(difference - .6) < .00001);
  return { drift, before, difference, after };
}

mkdirSync(directory, { recursive: true });
const serverOptions = { host: '127.0.0.1', port, strictPort: true, open: false };
const config = { configFile: false, cacheDir: resolve('node_modules/.vite-met', String(port)) } as const;
const server = draft
  ? await (await createServer({ ...config, server: { ...serverOptions, hmr: false } })).listen()
  : await preview({ ...config, build: { outDir: resolve(option('--build-dir', 'dist')) }, preview: serverOptions });
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--met-sculpture-visit-' + String(port)] });
  try {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    try {
      const errors: string[] = [];
      const page = await context.newPage();
      page.on('pageerror', e => { errors.push(e.message); });
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      const perf = quick ? null : await timing(page);
      if (perf) console.log(JSON.stringify({ ...perf, streamed: undefined, intervals: undefined }));
      for (const [name, pose] of Object.entries(cameras)) {
        await page.goto(origin + '?shot=1&noui=1&cam=' + pose.join(','));
        await page.waitForFunction(() => window.__shotReady, undefined, { timeout: 90000 });
        await capture(page, name + '.png');
      }
      await controls(page);
      const samples = await replay(page, 60, false, true);
      const comparison = quick ? null : compare(samples, await replay(page, 30, false, false), await replay(page, 30, true, false));
      record('run', { viewport, seed, phaseMs, cameras, query, seconds, fps, events, drags, ...(!pool && { cut, visit }), perf, comparison,
        stills, filmTime: 'Frame k samples k/30 + 1/60 seconds. Sample i is at (i+1)/hz.',
        quality: 'Default ACES exposure 1, DPR 1, native WebGL2, no upscaling or frame generation', errors });
      assert.deepEqual(errors, []);
      if (!quick) writeFileSync(join(directory, 'index.html'), player(fps, existsSync(join(directory, 'before', filmName + '.webm')), filmName));
    } finally { await context.close(); }
  } finally { await browser.close(); }
} finally { await server.close(); }
