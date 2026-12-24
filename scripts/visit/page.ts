/**
 * The page's side of the visit: its display clock taken in hand once the walk is ready, so that each step runs the very callbacks the page scheduled, for as long as
 * the replay says a frame lasted; its state read from `window.__met`; and its picture's light. Only the clock is replaced: keys and mouse are the browser's own.
 */
import type { Page } from '@playwright/test';

import type { Sample } from './checks.js';

interface Control {
  frozen: boolean;
  step: (ms: number) => void;
  sample: () => Sample;
  /** The canvas's light, 0 to 1 of the screen's white, averaged over squares of `size` pixels, row by row from the top. */
  light: (size: number) => number[];
}
type Host = Window & typeof globalThis & { visit: Control };
/** The crowd's facts, as a page with visitors gives them. */
type Life = { life?: { count: number; digest: string; ready: boolean } | null };

/** Call before the page is opened. */
export async function takeClock(page: Page, door: string): Promise<void> {
  await page.addInitScript((id) => {
    const host = window as Host;
    const native = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const queue = new Map<number, FrameRequestCallback>();
    const linear = new Float32Array(256).map((_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
    let time = 0;
    let key = -1;
    const visit: Control = {
      frozen: false,
      step(ms) {
        const jobs = [...queue.values()];
        if (jobs.length === 0) throw new Error('The page scheduled no frame.');
        queue.clear();
        time += ms;
        for (const job of jobs) job(time);
      },
      sample() {
        const met = window.__met;
        const state = met?.doors.find((d) => d.id === id);
        const shown = met?.perf.lastDrawn.doors.find((d) => d.id === id);
        if (!met || !state || !shown || shown.angle === null || !met.walk.eye || !met.walk.look) throw new Error('The page has no walk or no door.');
        const life = (met as Life).life ?? null;
        return { eye: met.walk.eye, look: met.walk.look, angle: state.angle, drawn: shown.angle, grounded: met.walk.onGround,
          stops: met.eye.stops, target: met.eye.target, white: met.eye.white, crowd: life?.digest ?? null, people: life?.count ?? 0 };
      },
      light(size) {
        const canvas = document.querySelector('canvas');
        const flat = document.createElement('canvas');
        const pen = flat.getContext('2d', { willReadFrequently: true });
        if (!canvas || !pen) throw new Error('The page has no picture.');
        flat.width = canvas.width;
        flat.height = canvas.height;
        pen.drawImage(canvas, 0, 0);
        const { data, width, height } = pen.getImageData(0, 0, flat.width, flat.height);
        const across = Math.floor(width / size);
        const down = Math.floor(height / size);
        const sums = new Array<number>(across * down).fill(0);
        for (let y = 0; y < down * size; y += 1) for (let x = 0; x < across * size; x += 1) {
          const at = 4 * (y * width + x);
          const block = Math.floor(y / size) * across + Math.floor(x / size);
          sums[block] = (sums[block] ?? 0) + 0.2126 * (linear[data[at] ?? 0] ?? 0) + 0.7152 * (linear[data[at + 1] ?? 0] ?? 0) + 0.0722 * (linear[data[at + 2] ?? 0] ?? 0);
        }
        return sums.map((s) => s / size ** 2);
      },
    };
    host.visit = visit;
    window.requestAnimationFrame = (job) => {
      if (visit.frozen) {
        queue.set(key, job);
        return key--;
      }
      return native((now) => {
        // Exact sixtieths from the first frame on, so that no run starts its walk with an odd remainder of a step.
        time = time === 0 ? now : time + 1000 / 60;
        const met = window.__met;
        // The crowd is made over the page's first seconds and then catches up with the clock: only once it has does each run start from the same people.
        const people = (met as Life | undefined)?.life?.ready ?? true;
        if (window.__shotReady && met?.walk.mode === 'walk' && !met.walk.preparing && people) visit.frozen = true;
        job(time);
      });
    };
    window.cancelAnimationFrame = (k) => {
      if (k < 0) queue.delete(k);
      else cancel(k);
    };
    // Playwright's calls count as gestures, so the page could take the pointer at load, which no visitor's browser lets it, and a drag's press would then use the
    // door. The walk looks round by dragging, as wherever a browser gives no lock.
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new DOMException('No pointer lock in a replay', 'NotAllowedError'));
  }, door);
}

/** Waits for the page to be ready. Eight of them load side by side, which took over 90 s beside other heavy work; how long one takes is the timing's to judge. */
export async function untilFrozen(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as Host).visit.frozen, undefined, { polling: 40, timeout: 240_000 });
}

/** Runs one frame that lasted `ms`, and returns the state after it. */
export function step(page: Page, ms: number): Promise<Sample> {
  return page.evaluate((lasted) => {
    const { visit } = window as Host;
    visit.step(lasted);
    return visit.sample();
  }, ms);
}

export const lightOf = (page: Page, size: number): Promise<number[]> => page.evaluate((s) => (window as Host).visit.light(s), size);

/** The canvas as a data URL. */
export const pictureOf = (page: Page, type: 'image/png' | 'image/webp'): Promise<string> => page.evaluate((kind) => {
  const canvas = document.querySelector('canvas');
  if (!canvas) throw new Error('The page has no picture.');
  return canvas.toDataURL(kind, 0.94);
}, type);
