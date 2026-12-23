/** Reproduce a visit through the middle Fifth Avenue doors against a local production build.
 * npm run entrance. No live server needed. --quick skips the film and benchmarks when checking a draft.
 * Use --build-dir=<path> and --out=<path> to capture a preserved build using identical inputs. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { chromium, type Page } from '@playwright/test';
import { preview } from 'vite';
import type * as Film from './entrance-film.js';

const { player, webm, videoFrame } = await import(new URL('./entrance-film.ts', import.meta.url).href) as typeof Film;
const option = (flag: string, fallback: string): string => process.argv.find((v) => v.startsWith(flag + '='))?.slice(flag.length + 1) ?? fallback;
const quick = process.argv.includes('--quick');
const dir = resolve(option('--out', quick ? 'output/entrance-draft' : 'output/entrance'));
const port = Number(process.env['MET_PORT'] ?? 5310);
const size = { width: 1600, height: 900 };
const door = 'hunt-entrance-middle';
const fps = 30;
const seconds = 12;
const seed = Number(option('--seed', '71629'));
assert.ok(Number.isSafeInteger(seed));
const query = 'walk=1&noui=1&spawn=0,3.63,6.45,0,5.54,-1.65';
const cameras = {
  wide: '2.2,5.6,8,0,6.2,-1.2',
  front: '0,6.57,5.43,0,6.57,-1.65',
  close: '.28,5.59,-.28,0,5.38,-1.72',
  reverse: '-1.3,5.6,-5.51,.08,5.6,-1.72',
  desk: '1.62,5.71,-13.9,.67,5.2,-15.25',
  above: '4.13,8.55,-13.01,.2,5.29,-17.625',
  corner: '37.02,5.127,-6.505,36.75,5.045,-6.75',
  extra: [((Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 * 4.8 - 2.4, 5.24, 2.8, 0, 5.7, -1.7].join(','),
};
const events = [
  [.5, 'down', 'w'], [4.7, 'up', 'w'], [5.1, 'press', 'e'],
  [6.1, 'down', 'w'], [11.2, 'up', 'w'],
] as const;
// Drag the unlocked walk view down toward the handles and lift it to the vault.
const drags = [[3.1, 4.5, 210, 732], [5.4, 6.9, 732, 112]] as const;
async function look(page: Page, i: number, hz: number): Promise<void> {
  for (const [start, stop, from, to] of drags) {
    const a = Math.round(start * hz), b = Math.round(stop * hz);
    if (i < a || i > b) continue;
    const t = (i - a) / (b - a);
    await page.mouse.move(800, from + Math.round((to - from) * t * t * (3 - 2 * t)));
    if (i === a) await page.mouse.down();
    if (i === b) await page.mouse.up();
  }
}
const site = 'http://127.0.0.1:' + String(port) + '/';
mkdirSync(dir, { recursive: true });

interface Control {
  frozen: boolean;
  step: (dt: number) => void;
  inspect: () => { eye: readonly number[]; look: readonly number[]; angle: number; drawn: number; grounded: boolean };
}
type Host = Window & typeof globalThis & { visit: Control };

/** Pause only the display clock, after the application and collision world are ready.
 * Step runs the callbacks the real page scheduled. All inputs are Playwright keyboard actions. */
async function controlled(page: Page): Promise<void> {
  await page.addInitScript((id) => {
    const host = window as Host;
    const native = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const queue = new Map<number, FrameRequestCallback>();
    let time = 0, key = -1;
    const visit: Control = {
      frozen: false,
      step(dt) {
        const jobs = Array.from(queue.values());
        if (!jobs.length) throw new Error('No animation callback was scheduled');
        queue.clear();
        time += dt;
        for (const fn of jobs) fn(time);
      },
      inspect() {
        const met = window.__met;
        const d = met?.doors.find((v) => v.id === id);
        const shown = met?.perf.lastDrawn.doors.find((v) => v.id === id);
        if (!met || !d || !shown || shown.angle === null || !met.walk.eye || !met.walk.look) throw new Error('Missing walk or door state');
        return { eye: met.walk.eye, look: met.walk.look, angle: d.angle, drawn: shown.angle, grounded: met.walk.onGround };
      },
    };
    host.visit = visit;
    window.requestAnimationFrame = (fn) => {
      if (visit.frozen) { queue.set(key, fn); return key--; }
      return native((now) => {
        time = now;
        if (window.__shotReady && window.__met?.walk.mode === 'walk' && !window.__met.walk.preparing) visit.frozen = true;
        fn(now);
      });
    };
    window.cancelAnimationFrame = (k) => { if (k < 0) queue.delete(k); else cancel(k); };
    // Playwright's own calls count as gestures, so the page could take the pointer at load, which no visitor's browser lets it, and a drag's press would then use
    // the door. The walk looks round by dragging, as wherever a browser gives no lock.
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new DOMException('No pointer lock in a replay', 'NotAllowedError'));
  }, door);
}

async function replay(page: Page, hz: number, open: boolean, film: boolean) {
  await page.goto(site + '?' + query);
  await page.waitForFunction(() => (window as Host).visit.frozen, undefined, { polling: 40 });
  const initial = await page.evaluate(() => (window as Host).visit.inspect());
  const paused = await page.evaluate(() => {
    const visit = (window as Host).visit;
    visit.step(0);
    return visit.inspect();
  });
  assert.deepEqual(paused, initial);
  const frames: Buffer[] = [];
  const samples: ReturnType<Control['inspect']>[] = [];
  const n = hz * seconds;
  for (let i = 0; i <= n; i++) {
    await look(page, i, hz);
    for (const [at, action, key] of events) {
      if (Math.round(at * hz) !== i || (!open && key === 'e')) continue;
      if (action === 'press') await page.keyboard.press(key);
      else await page.keyboard[action](key);
    }
    const sample = await page.evaluate((dt) => {
      const visit = (window as Host).visit;
      if (dt) visit.step(dt);
      return visit.inspect();
    }, i === n ? 0 : 1000 / hz);
    samples.push(sample);
    if (i < n && film && i % (hz / fps) === 0) {
      const k = i * fps / hz;
      if (!quick) frames.push(videoFrame(await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) throw new Error('No viewer canvas');
        return canvas.toDataURL('image/webp', .94);
      })));
      if ([0, 70, 138, 153, 157, 161, 162, 163, 164, 165, 170, 174, 200, 220, 270, 353].includes(k)) {
        const png = await page.evaluate(() => document.querySelector('canvas')?.toDataURL().split(',')[1]);
        assert.ok(png);
        writeFileSync(join(dir, 'frame-' + String(k).padStart(3, '0') + '.png'), Buffer.from(png, 'base64'));
      }
    }
  }
  if (frames.length) writeFileSync(join(dir, 'entrance.webm'), webm(frames, size.width, size.height, fps));
  const mid = samples[Math.round(hz * 5.45) - 1];
  const end = samples.at(-1);
  const held = samples[Math.round(5 * hz) - 1];
  const peak = Math.max(...samples.map((s) => Math.abs(s.angle - s.drawn)));
  const openedAt = (samples.findIndex((s) => s.angle >= 89.999) + 1) / hz;
  const result = { hz, open, initial, held, mid, end, peak, openedAt: open ? openedAt : null };
  console.log(JSON.stringify(result));
  writeFileSync(join(dir, 'walk-' + String(hz) + (open ? '' : '-closed') + '.json'), JSON.stringify({ ...result, events: events.filter(([, , key]) => open || key !== 'e'), drags,
    sampleTime: 'in seconds, sample i is at (i + 1) / hz', samples: samples.slice(0, n) }));
  assert.ok(peak < .05, 'The drawn angle diverged from collision');
  assert.ok(samples.every((s) => s.eye.every(Number.isFinite) && Number.isFinite(s.angle)));
  assert.ok(held && (held.eye[2] ?? 0) > -1.41 && (held.eye[2] ?? 0) < -1.22 && held.angle === 0);
  assert.ok((held.look[1] ?? 0) < -.5 && Math.abs((held.eye[1] ?? 0) - 5.71) < .003);
  assert.ok(end && end.grounded && (end.look[1] ?? 0) > .12);
  if (open) {
    assert.ok(Math.abs(openedAt - 5.8) <= 1 / hz + 1e-6);
    assert.ok(mid && Math.abs(mid.angle - 45) < 5);
    assert.ok(end.angle === 90 && (end.eye[2] ?? 0) < -10);
  } else {
    assert.ok(end.angle === 0 && Math.abs((end.eye[2] ?? 0) - (held.eye[2] ?? 0)) < .002);
  }
  return samples;
}

/** Real rAF intervals in the shipping viewer. No stepping, film encoding, screenshots or
 * forced GPU synchronisation during the measured moving frames. */
async function timing(page: Page) {
  await page.goto(site + '?' + query);
  await page.waitForFunction(() => window.__shotReady && !window.__met?.walk.preparing);
  await page.keyboard.down('w');
  try {
    return await page.evaluate(async () => {
      const canvas = document.querySelector('canvas');
      const gl = canvas?.getContext('webgl2');
      const met = window.__met;
      if (!gl || !met) throw new Error('No renderer');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const device = String(gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
      const tick = (): Promise<number> => new Promise((resolveFrame) => requestAnimationFrame(resolveFrame));
      for (let i = 0; i < 32; i++) await tick();
      const intervals: number[] = [];
      let start = await tick();
      let last = met.perf.lastDrawn;
      const count = last.frame;
      const z = last.camera[2];
      for (let i = 0; i < 180; i++) {
        const now = await tick();
        const current = met.perf.lastDrawn;
        // An idle frame at the closed doors must never improve the result.
        if (current.frame > last.frame && current.camera[2] < last.camera[2] - .001) intervals.push(now - start);
        last = current;
        start = now;
      }
      const distance = z - last.camera[2];
      const sorted = [...intervals].sort((a, b) => a - b);
      const moving = sorted.length;
      return { device, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], distance,
        rendered: last.frame - count, moving, ready: met.perf.readyMs, build: met.perf.buildMs, work: met.walk.frameMs,
        median: sorted[Math.ceil(moving * .5) - 1], p95: sorted[Math.ceil(moving * .95) - 1], intervals, gpuSyncMs: met.benchmark(12) };
    });
  } finally { await page.keyboard.up('w'); }
}

const server = await preview({ configFile: false, cacheDir: resolve('node_modules/.vite-met', String(port)),
  build: { outDir: resolve(option('--build-dir', 'dist')) }, preview: { host: '127.0.0.1', port, strictPort: true } });
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--met-visit-' + String(port)] });
  try {
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
    try {
      const errors: string[] = [];
      context.on('page', (p) => {
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      });
      const page = await context.newPage();
      const perf = quick ? null : await timing(page);
      console.log(JSON.stringify(perf && { ...perf, intervals: undefined }));
      for (const [name, pose] of Object.entries(cameras)) {
        await page.goto(site + '?shot=1&noui=1&cam=' + pose);
        await page.waitForFunction(() => window.__shotReady);
        await page.screenshot({ path: join(dir, name + '.png') });
      }
      await controlled(page);
      const samples = await replay(page, 60, true, true);
      const camera = await page.evaluate(() => window.__met?.camera);
      assert.deepEqual(camera?.position, samples.at(-1)?.eye, 'Save the final camera of the filmed walk');
      let comparison = null;
      if (!quick) {
        const slower = await replay(page, 30, true, false);
        const shut = await replay(page, 30, false, false);
        const drift = Math.max(...slower.slice(0, -1).map((s, i) => Math.abs((s.eye[2] ?? 0) - (samples[2 * i + 1]?.eye[2] ?? 0))));
        console.log('Largest trajectory difference (m)', drift);
        assert.ok(drift < .021);
        const control = Math.max(...shut.slice(0, 153).map((s, i) => Math.abs((s.eye[2] ?? 0) - (slower[i]?.eye[2] ?? 0))));
        console.log('Largest difference before E (m)', control);
        assert.ok(control < .021);
        comparison = { maxZDifferenceM: drift, beforeEDifferenceM: control };
        assert.ok(perf && perf.distance > 1 && perf.moving >= 150, 'Insufficient moving frames before door contact');
      }
      writeFileSync(join(dir, 'run.json'), JSON.stringify({ size, camera, cameras, query, seconds, seed, fps, events, drags, perf, comparison,
        filmTime: 'video frame i samples the walk at i / 30 + 1 / 60 seconds', stillFov: 45,
        quality: 'Default, DPR 1, ACES exposure 1, native WebGL2, no frame generation', errors }, null, 2));
      assert.deepEqual(errors, []);
      if (!quick) writeFileSync(join(dir, 'index.html'), player(fps, existsSync(join(dir, 'before', 'entrance.webm'))));
    } finally { await context.close(); }
  } finally { await browser.close(); }
} finally { await server.close(); }
