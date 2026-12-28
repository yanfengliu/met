/**
 * Shared helpers for the control tests. Tests drive the page only through real input (clicks, drags, keys); they read state from the read-only
 * `window.__met` and the canvas pixels, and never write either. Nothing here names a step or chapter: facts come from `window.__met`.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three';

import { budgetsAsserted } from '../../scripts/budgets.js';
import type { MetFacts } from '../../src/viewer/facts.js';
import { FRAME_WINDOW } from '../../src/walk/walk-mode.js';

export type Facts = Omit<MetFacts, 'benchmark'>;

/** Collects console errors and uncaught exceptions; `expectClean` fails the test if any arrived. */
export function watchErrors(page: Page): { expectClean: () => void } {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`uncaught exception: ${error.message}`));
  return {
    expectClean: () => {
      expect(problems, 'console errors and uncaught exceptions').toEqual([]);
    },
  };
}

/**
 * Opens the page with `query` and waits up to 20 s times the CPU throttle for the capture flag.
 * A short-lived prompt can appear while the museum is still loading. Observe it alongside the readiness check.
 */
export async function open(page: Page, query = '', duringLoad?: (readyTimeout: number) => Promise<void>): Promise<Facts> {
  await page.goto(`/?${query}`);
  const ms = 20_000 * throttleRate();
  const ready = page.waitForFunction(() => window.__shotReady === true, undefined, { timeout: ms }).catch(() => {
    throw new Error(`The page /?${query} never set window.__shotReady within ${String(ms)} ms (src/main.ts sets it once the requested state has drawn 5 frames).`);
  });
  await Promise.all([ready, duringLoad?.(ms)]);
  return facts(page);
}

/**
 * Makes the page's browser give no pointer lock, as one without it does (an iframe without the permission): `requestPointerLock` is refused, with
 * the `pointerlockerror` the browser fires. Walking then keeps the pointer free, so drags turn the view and the mouse reaches the walking screen's
 * controls, which a locked pointer cannot: with the lock, Esc leaves walk mode first (docs/design/spec.md, Walk mode: Looking). The headless system
 * Chrome grants a request made in a user's gesture, as entering walk mode by F, the Walk toggle or a spawn makes it. Call before `open`.
 */
export async function noPointerLock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Element.prototype.requestPointerLock = function refused(): Promise<void> {
      setTimeout(() => { document.dispatchEvent(new Event('pointerlockerror')); }, 0);
      return Promise.reject(new DOMException('This browser gives no pointer lock.', 'NotSupportedError'));
    };
  });
}

/**
 * Locks the pointer to the walking view as a person does where entering gave no lock (at load with `walk=1`, no gesture): the mouse goes to the
 * canvas's centre with no button down, so the free view does not turn, and a click there, which uses no door, asks for the lock, which the headless
 * system Chrome grants. Waits until the page says the pointer is locked; from then on the mouse turns the view as it moves (work unit 14).
 */
export async function lockPointer(page: Page): Promise<void> {
  const canvas = await page.getByTestId('canvas').boundingBox();
  if (canvas === null) throw new Error('The canvas has no box.');
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction(() => window.__met?.walk.pointerLocked === true);
}

/** The CPU throttle MET_CPU_THROTTLE asks for: a factor above 1, or 1. */
export function throttleRate(): number {
  const rate = Number(process.env['MET_CPU_THROTTLE'] ?? '1');
  return rate > 1 ? rate : 1;
}

/**
 * Slows the page's main thread by the factor MET_CPU_THROTTLE names (CDP Emulation.setCPUThrottlingRate), so a walk test can be shown to hold under load;
 * unset or 1 changes nothing. The CDP session stays open, as the emulation lasts only while it is attached.
 */
export async function throttle(page: Page): Promise<void> {
  const rate = throttleRate();
  if (rate === 1) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
}

export async function facts(page: Page): Promise<Facts> {
  return (await page.evaluate(() => JSON.parse(JSON.stringify(window.__met)) as unknown)) as Facts;
}

/** Waits for two animation frames, so the frame after the last input has been drawn. */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(() => { resolve(); }); }); }));
}

/**
 * Hold the museum clock to compare views of the plaza. The eye and sky settle on their own time.
 * So do the arriving visitors and the entrance doors they hold. Check that drawing stops after they appear.
 */
export async function still(page: Page): Promise<void> {
  if (!(await facts(page)).time.held) await page.keyboard.press('KeyP');
  await settle(page);
  await page.waitForFunction(() => {
    const met = window.__met;
    return met !== undefined && met.time.held && met.sky.whole && met.eye.still;
  }, undefined, { timeout: 12_000 * throttleRate() });
  await settle(page);
  await page.waitForFunction(() => {
    const life = window.__met?.life;
    return life?.ready === true && life.drawn.some((n) => n > 0);
  });
  await expect.poll(async () => {
    const frame = await page.evaluate(() => window.__met?.perf.framesRendered);
    await settle(page);
    return (await page.evaluate(() => window.__met?.perf.framesRendered)) === frame;
  }).toBe(true);
}

/** Mean luminance (0-255) of each cell of a `cols` x `rows` grid over the canvas, top row first, read from the drawing buffer. */
export async function lumaGrid(page: Page, cols = 16, rows = 9): Promise<number[]> {
  await settle(page);
  return page.evaluate(
    ([c, r]) => {
      const canvas = document.querySelector('canvas');
      const gl = canvas?.getContext('webgl2');
      if (!canvas || !gl) throw new Error('lumaGrid: the page has no WebGL2 canvas.');
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const sums = new Array<number>(c * r).fill(0);
      const counts = new Array<number>(c * r).fill(0);
      for (let y = 0; y < h; y += 2) {
        const row = Math.min(r - 1, Math.floor(((h - 1 - y) / h) * r));
        for (let x = 0; x < w; x += 2) {
          const i = (y * w + x) * 4;
          const cell = row * c + Math.min(c - 1, Math.floor((x / w) * c));
          sums[cell] = (sums[cell] ?? 0) + 0.2126 * (px[i] ?? 0) + 0.7152 * (px[i + 1] ?? 0) + 0.0722 * (px[i + 2] ?? 0);
          counts[cell] = (counts[cell] ?? 0) + 1;
        }
      }
      return sums.map((s, k) => s / Math.max(1, counts[k] ?? 1));
    },
    [cols, rows] as const,
  );
}

/** Indices of cells whose luminance differs by more than `threshold`. */
export function changedCells(a: readonly number[], b: readonly number[], threshold = 3): number[] {
  return a.flatMap((value, i) => (Math.abs(value - (b[i] ?? value)) > threshold ? [i] : []));
}

/** The four corner cells of a `cols` x `rows` grid. */
export function cornerCells(cols = 16, rows = 9): number[] {
  return [0, cols - 1, (rows - 1) * cols, rows * cols - 1];
}

/** Clicks a control the way a person does: moves there and presses the primary button. */
export async function press(page: Page, testid: string): Promise<void> {
  await page.getByTestId(testid).click();
}

/** Opens the View menu, the page's one menu, by its button if it is closed. */
export async function openMenu(page: Page, menu: 'view-menu'): Promise<void> {
  if (await page.getByTestId(menu).isHidden()) await press(page, `${menu}-button`);
  await expect(page.getByTestId(menu)).toBeVisible();
}

export type Camera = Facts['camera'];

type Triple = readonly [number, number, number];

export const distance = (p: Triple, q: Triple): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

export const centreOf = (b: { readonly min: Triple; readonly max: Triple }): [number, number, number] => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];

export async function camera(page: Page): Promise<Camera> {
  const value = await page.evaluate(() => (window.__met === undefined ? null : (JSON.parse(JSON.stringify(window.__met.camera)) as unknown)));
  if (value === null) throw new Error('window.__met is not published, so the camera cannot be read.');
  return value as Camera;
}

/** The larger of the distances between two cameras' positions and between their targets, in metres. */
export function cameraGap(a: Camera, b: Camera): number {
  const d = (p: readonly number[], q: readonly number[]): number => Math.hypot(...p.map((v, i) => v - (q[i] ?? Number.NaN)));
  return Math.max(d(a.position, b.position), d(a.target, b.target));
}

/** The camera once it has stopped: two reads 150 ms apart that agree within 0.1 mm. */
export async function settledCamera(page: Page, timeout = 6000): Promise<Camera> {
  const end = Date.now() + timeout;
  let last = await camera(page);
  for (;;) {
    await page.waitForTimeout(150);
    const now = await camera(page);
    if (cameraGap(now, last) < 1e-4) return now;
    if (Date.now() > end) throw new Error(`The camera did not settle within ${String(timeout)} ms; it last moved ${cameraGap(now, last).toFixed(4)} m in 150 ms.`);
    last = now;
  }
}

/**
 * The largest |x| or |y|, in normalized device coordinates, of the 8 corners of `bounds` seen from `cam` (its fov and aspect, +Y up as the orbit
 * controls keep it): at most 1 when the whole box is in frame; Infinity when a corner lies behind the camera.
 */
export function cornerReach(cam: Camera, bounds: Facts['bounds']): number {
  const c = new PerspectiveCamera(cam.fov, cam.aspect, cam.near, cam.far);
  c.position.set(...cam.position);
  c.lookAt(new Vector3(...cam.target));
  c.updateMatrixWorld();
  const forward = new Vector3(...cam.target).sub(c.position).normalize();
  let reach = 0;
  for (const x of [bounds.min[0], bounds.max[0]]) {
    for (const y of [bounds.min[1], bounds.max[1]]) {
      for (const z of [bounds.min[2], bounds.max[2]]) {
        const corner = new Vector3(x, y, z);
        if (!(corner.clone().sub(c.position).dot(forward) > 0)) return Infinity;
        const p = corner.project(c);
        reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
      }
    }
  }
  return reach;
}

/** Opens the view menu and clicks the preset's item. */
export async function choosePreset(page: Page, id: string): Promise<void> {
  await openMenu(page, 'view-menu');
  await press(page, `preset-${id}`);
}

/** A walking frame's cost where the walker stands: the median frame interval, the page's median work per walking frame, a GPU-synced render (ms). */
export interface WalkingBudget {
  readonly interval: number;
  readonly work: number;
  readonly gpu: number;
}

/**
 * Holds W (with Shift when `run`) where the walker stands for as many frames as the page's own reading of a walking frame's work spans
 * (`window.__met.walk.frameMs`, the median of its last FRAME_WINDOW walking frames: physics, the look target, the camera and the render call), so that
 * reading is of these frames and no others, and reports it with the frame interval's median over them and the mean of 30 renders each synced with the
 * GPU (`benchmark`). The sample is not cut short in time: fewer frames would leave earlier, standing frames in the page's window, and a slow walk could
 * pass behind them (review 1, F12). So a slow machine takes longer over the frames and the walker goes farther in them, 1.4 m at 166 frames a second
 * and 8 m at 30, and nothing after a sample may rest on where the walker then stands (review 0, F10; review 1, F13).
 */
export async function walkingBudget(page: Page, run = false): Promise<WalkingBudget> {
  if (run) await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  // The page's work median is read inside the last sampled frame, so no later frame has entered its window by then (review 2, F16).
  const { intervals, work } = await page.evaluate((frames) => new Promise<{ intervals: number[]; work: number }>((resolve) => {
    const times: number[] = [];
    const tick = (now: number): void => {
      times.push(now);
      if (times.length <= frames) requestAnimationFrame(tick);
      else resolve({ intervals: times.slice(1).map((t, i) => t - (times[i] ?? t)), work: window.__met?.walk.frameMs ?? Number.NaN });
    };
    requestAnimationFrame(tick);
  }), FRAME_WINDOW);
  await page.keyboard.up('KeyW');
  if (run) await page.keyboard.up('Shift');
  const gpu = await page.evaluate(() => window.__met?.benchmark(30) ?? Number.NaN);
  const sorted = [...intervals].sort((a, b) => a - b);
  return { interval: sorted[Math.floor(sorted.length / 2)] ?? Number.NaN, work, gpu };
}

/**
 * Holds a timing budget (docs/design/spec.md, Budgets; work unit 30): `measured` is the budget's reading and `check` its comparison with the budget, and
 * nothing else. With MET_BUDGETS=1, as `npm run budgets` sets it (scripts/budgets.ts), the comparison asserts as any check does; unset, as in `npm run
 * verify`, a budget it finds broken is printed, named, and the test goes on, since how long a frame or a build takes depends on what else the machine is
 * doing. Only an assertion's failure is caught there: anything else `check` throws fails the test. Either way the reading must be a finite number, so a
 * budget not measured at all, its reading missing from the page or no frame timed, fails the test (review 0, F1), and the test must carry the tag
 * `@budget`, which `npm run budgets` runs (`--grep @budget`), so that no budget is held where it would never be asserted.
 */
export function budgetCheck(name: string, measured: number, check: () => void): void {
  const info = test.info();
  if (!info.tags.includes('@budget')) throw new Error(`The budget "${name}" is held in "${info.title}", which is not tagged @budget, so npm run budgets would never assert it: give the test { tag: '@budget' }.`);
  expect(Number.isFinite(measured), `${name}: measured, a finite number read from the page, not ${String(measured)}`).toBe(true);
  if (budgetsAsserted()) {
    check();
    return;
  }
  try {
    check();
  } catch (error) {
    // Playwright's assertion errors carry their matcher's result; any other error is the test's own.
    if (!(error instanceof Error) || !('matcherResult' in error)) throw error;
    console.log(`${name}: over its budget, not asserted, since MET_BUDGETS is not 1 (npm run budgets asserts it): ${error.message.replace(/\s*\n\s*/g, ' ')}`);
  }
}

/** The 60-frames-a-second budget a walking frame keeps on this machine: work and a GPU-synced render under 16.7 ms, the interval within 10% of it. */
export function expectWalkingBudget(budget: WalkingBudget, where: string): void {
  const report = `walking ${where}: frame interval median ${budget.interval.toFixed(2)} ms, work median ${budget.work.toFixed(2)} ms, render with GPU sync ${budget.gpu.toFixed(2)} ms`;
  console.log(report);
  budgetCheck('a walking frame’s median work', budget.work, () => { expect(budget.work, report).toBeLessThan(16.7); });
  budgetCheck('a walking frame’s GPU-synced render', budget.gpu, () => { expect(budget.gpu, report).toBeLessThan(16.7); });
  budgetCheck('a walking frame’s median interval', budget.interval, () => { expect(budget.interval, report).toBeLessThan(16.7 * 1.1); });
}

/** Drags across the canvas with the primary button from its centre, `steps` moves of (dx, dy) pixels each, as a quick flick. */
export async function dragCanvas(page: Page, dx: number, dy: number, steps: number): Promise<void> {
  const box = await page.getByTestId('canvas').boundingBox();
  if (box === null) throw new Error('The canvas has no box.');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let k = 1; k <= steps; k += 1) await page.mouse.move(x + k * dx, y + k * dy);
  await page.mouse.up();
}
