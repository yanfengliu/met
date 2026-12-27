/** Under a glancing light the marble showed a checkerboard in the installed
 * view. A gradient taken from adjacent fragments gives every pair the same
 * slope. Test the statistics of neighbouring pixels inside the arm, well
 * away from the silhouette. See the defect register for the red proof. */
import { expect, test } from '@playwright/test';

import { open, watchErrors } from './helpers.js';

test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

test('crossing the reach of Ruth preserves the light on the face, locks, grain and robe', async ({ page }) => {
  const errors = watchErrors(page);
  // The two eyes straddle the 3.75 m boundary by 0.06 mm each. Fix
  // direction, lens, light and resolution, and wait for the actual swap.
  const sample = async (advance: number): Promise<number[]> => {
    const x = 84.10417398 + advance, z = -118.88424627 + .141934 * advance;
    const camera = [x, 5.11000017, z, x + .988786681, 5.058966019, z + .140343916];
    const scene = await open(page, 'shot=1&noui=1&cam=' + camera.join(','));
    expect(scene.detail.failed).toBe(0);
    expect(scene.featured.drawn).toBe(advance > 0 ? 1 : 0);
    if (advance > 0) expect(scene.featured.triangles).toBeGreaterThan(180_000);
    return page.evaluate(() => {
      const gl = document.querySelector('canvas')?.getContext('webgl2');
      if (!gl || gl.drawingBufferWidth !== 1600 || gl.drawingBufferHeight !== 900) throw new Error('Expected a native 1600 × 900 buffer');
      const data = new Uint8Array(119 * 298 * 4);
      gl.readPixels(745, 296, 119, 298, gl.RGBA, gl.UNSIGNED_BYTE, data);
      return Array.from({ length: 119 * 298 }, (_, j) => Math.round(.21 * (data[j * 4] ?? 0)
        + .72 * (data[j * 4 + 1] ?? 0) + .07 * (data[j * 4 + 2] ?? 0)));
    });
  };
  const a = await sample(-.00006), b = await sample(.00006);
  for (const frame of [a, b]) {
    expect(frame.filter(v => v > 180).length).toBeGreaterThan(8000);
    expect(frame.filter(v => v < 110).length).toBeGreaterThan(1500);
  }
  const delta = a.map((v, i) => Math.abs(v - (b[i] ?? 0))).sort((x, y) => x - y);
  const mean = delta.reduce((sum, n) => sum + n, 0) / delta.length;
  const p95 = delta[Math.floor(.95 * delta.length)] ?? Infinity;
  console.log('Approaching Ruth at the detail boundary', { mean, p95 });
  expect(mean).toBeLessThan(.8);
  expect(p95).toBeLessThan(3);
  errors.expectClean();
});

test('the Amazon has visible grain without a two-pixel pattern across the raised arm', async ({ page }) => {
  const errors = watchErrors(page);
  const scene = await open(page, 'shot=1&noui=1&cam=-60.19,7.023,-18.851,-60.327,6.82,-19.47');
  expect(scene.detail.failed).toBe(0);
  expect(scene.featured.triangles).toBeGreaterThan(210_000);
  const { size, mean, across, along } = await page.evaluate(() => {
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!gl) throw new Error('Missing WebGL canvas');
    const w = 120, h = 172;
    const pixels = new Uint8Array((w + 1) * (h + 1) * 4);
    // One spare column and row give equal numbers of odd and even edges.
    gl.readPixels(412, 382, w + 1, h + 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const luma = (x: number, y: number): number => {
      const i = (x + y * (w + 1)) * 4;
      return .299 * (pixels[i] ?? 0) + .587 * (pixels[i + 1] ?? 0) + .114 * (pixels[i + 2] ?? 0);
    };
    let mean = 0;
    const across = [0, 0], along = [0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = luma(x, y);
      mean += a;
      across[x % 2] = (across[x % 2] ?? 0) + Math.abs(luma(x + 1, y) - a);
      along[y % 2] = (along[y % 2] ?? 0) + Math.abs(luma(x, y + 1) - a);
    }
    const average = (v: number) => v * 2 / (w * h);
    return { size: [gl.drawingBufferWidth, gl.drawingBufferHeight], mean: mean / (w * h),
      across: across.map(average), along: along.map(average) };
  });
  expect(size).toEqual([1600, 900]);
  expect(mean).toBeGreaterThan(60);
  expect(mean).toBeLessThan(211);
  console.log('Glancing light across the arm', { mean, across, along });
  for (const [even = 0, odd = 0] of [across, along]) {
    expect(Math.min(even, odd)).toBeGreaterThan(.8);
    expect(Math.max(even, odd)).toBeLessThan(7.5);
    expect(Math.abs(odd - even) / (odd + even)).toBeLessThan(.09);
  }
  errors.expectClean();
});
