/** Under a glancing light the marble showed a checkerboard in the installed
 * view. A gradient taken from adjacent fragments gives every pair the same
 * slope. Test the statistics of neighbouring pixels inside the arm, well
 * away from the silhouette. See the defect register for the red proof. */
import { expect, test } from '@playwright/test';

import { open, watchErrors } from './helpers.js';

test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

test('the Amazon has visible grain without a two-pixel pattern across the raised arm', async ({ page }) => {
  const errors = watchErrors(page);
  const scene = await open(page, 'shot=1&noui=1&cam=-85.96,7.023,-15.099,-85.823,6.82,-14.48');
  expect(scene.detail.failed).toBe(0);
  expect(scene.detail.triangles).toBeGreaterThan(210_000);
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
