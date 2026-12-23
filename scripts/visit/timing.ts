/**
 * The visit in real time, on the page's own clock: a first load in a new browser, then the same keys and drags by the wall clock, with every frame's length noted.
 * Nothing is captured, encoded or synchronised while it is measured.
 */
import type { Page } from '@playwright/test';

import type * as Route from './route.js';

export interface Timing {
  readonly gpu: string;
  /** The canvas's own pixels. */
  readonly buffer: readonly number[];
  readonly readyMs: number;
  readonly buildMs: number;
  /** Lengths in ms of the frames in which the eye moved or turned, on the steps and past the doors. */
  readonly outside: readonly number[];
  readonly inside: readonly number[];
  readonly gpuSyncMs: number;
}

export async function timeVisit(page: Page, url: string, route: Pick<typeof Route, 'KEYS' | 'DRAGS' | 'dragAt' | 'SECONDS' | 'DOOR_Z'>): Promise<Timing> {
  await page.goto(url);
  await page.waitForFunction(() => window.__shotReady && !window.__met?.walk.preparing, undefined, { timeout: 90_000 });
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new DOMException('No pointer lock while timing', 'NotAllowedError'));
  });
  // Warm up: a second of whatever the page still has to do.
  await page.waitForTimeout(1000);
  const measured = page.evaluate(async ({ seconds, doorZ }) => {
    const met = window.__met;
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!met || !gl) throw new Error('The page draws nothing.');
    const tick = (): Promise<number> => new Promise((resolve) => { requestAnimationFrame(resolve); });
    const frames: { ms: number; z: number }[] = [];
    const poseNow = (): number[] => [...met.camera.position, ...(met.walk.look ?? [])];
    let before = await tick();
    let was = poseNow();
    const end = before + 1000 * seconds;
    while (before < end) {
      const now = await tick();
      const pose = poseNow();
      // A still eye's frames are often not drawn at all, and must not improve the result.
      if (pose.some((v, i) => Math.abs(v - (was[i] ?? 0)) > 1e-4)) frames.push({ ms: now - before, z: pose[2] ?? 0 });
      was = pose;
      before = now;
    }
    const split = (inside: boolean): number[] => frames.filter((f) => f.z < doorZ === inside).map((f) => f.ms);
    return { gpu: met.gpu, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], readyMs: met.perf.readyMs ?? Number.NaN, buildMs: met.perf.buildMs,
      outside: split(false), inside: split(true), gpuSyncMs: met.benchmark(12) };
  }, { seconds: route.SECONDS, doorZ: route.DOOR_Z });
  const start = performance.now();
  const until = async (t: number): Promise<void> => {
    const left = 1000 * t - (performance.now() - start);
    if (left > 0) await new Promise((resolve) => { setTimeout(resolve, left); });
  };
  const moves: { t: number; does: () => Promise<void> }[] = [];
  for (const [t, action, key] of route.KEYS) moves.push({ t, does: () => (action === 'press' ? page.keyboard.press(key) : page.keyboard[action](key)) });
  const tick = 1 / 30;
  for (let i = 0; i <= route.SECONDS / tick; i += 1) {
    const drag = route.dragAt(i * tick, tick);
    if (drag === null) continue;
    moves.push({ t: i * tick, does: async () => {
      await page.mouse.move(drag.x, drag.y);
      if (drag.starts) await page.mouse.down();
      if (drag.ends) await page.mouse.up();
    } });
  }
  moves.sort((a, b) => a.t - b.t);
  for (const { t, does } of moves) {
    await until(t);
    await does();
  }
  return measured;
}
