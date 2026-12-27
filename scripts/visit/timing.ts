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
  /** Where the live walk stood when sampling ended, before the benchmark. */
  readonly endZ: number | null;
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
      endZ: met.walk.eye?.[2] ?? null, outside: split(false), inside: split(true), gpuSyncMs: met.benchmark(12) };
  }, { seconds: route.SECONDS, doorZ: route.DOOR_Z });
  const start = performance.now();
  await playVisit(page, route, async (t) => {
    const left = 1000 * t - (performance.now() - start);
    if (left > 0) await new Promise((resolve) => { setTimeout(resolve, left); });
  });
  return measured;
}

interface Controls {
  readonly keyboard: Pick<Page['keyboard'], 'press' | 'up' | 'down'>;
  readonly mouse: Pick<Page['mouse'], 'move' | 'up' | 'down'>;
}

/** Play both hands by the wall clock. A mouse move can take two frames to acknowledge.
 * Waiting for each reply before sending the next move used to hold E and W back by seconds.
 * Keep the order of the keys and both ends of each drag. As with physical input, the browser
 * may receive several positions between frames. Only release after the last one arrives. */
export async function playVisit({ keyboard, mouse }: Controls, route: Pick<typeof Route, 'KEYS' | 'DRAGS' | 'dragAt'>, until: (t: number) => Promise<void>): Promise<void> {
  async function keys(): Promise<void> {
    for (const [t, action, key] of route.KEYS) {
      await until(t);
      await keyboard[action](key);
    }
  }
  async function drags(): Promise<void> {
    const hz = 30;
    for (const { from, to, x, y } of route.DRAGS) {
      await until(from);
      await mouse.move(x[0], y[0]);
      await mouse.down();
      const count = Math.round((to - from) * hz);
      await Promise.all(Array.from({ length: count }, async (_, i) => {
        const t = (Math.round(from * hz) + i + 1) / hz;
        const drag = route.dragAt(t, 1 / hz);
        if (!drag) throw new Error('Missing drag sample at ' + String(t));
        await until(t);
        await mouse.move(drag.x, drag.y);
      }));
      await mouse.up();
    }
  }
  await Promise.all([keys(), drags()]);
}
