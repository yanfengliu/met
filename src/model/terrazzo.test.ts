/** The terrazzo's tile (./terrazzo.ts): the same every time, seamless, and near the means that the finish (./finishes.ts) takes out again. */
import { expect, it } from 'vitest';

import { TERRAZZO_SIDE, terrazzoTexels } from './terrazzo.js';

const texels = terrazzoTexels();
const at = (i: number, j: number, channel: number): number => texels[4 * (j * TERRAZZO_SIDE + i) + channel] ?? 0;
/** How much a channel changes from one column, or row, to the next, on the mean along it. */
function step(channel: number, from: number, to: number, down: boolean): number {
  let sum = 0;
  for (let k = 0; k < TERRAZZO_SIDE; k += 1) sum += Math.abs(down ? at(k, from, channel) - at(k, to, channel) : at(from, k, channel) - at(to, k, channel));
  return sum / TERRAZZO_SIDE;
}

it('is the same every time', () => {
  expect(Buffer.from(terrazzoTexels()).equals(Buffer.from(texels))).toBe(true);
});

it('has the means that the finish divides by, and enough tones to show the stones', () => {
  for (const [channel, low, high] of [[0, 0.42, 0.58], [1, 0.48, 0.52], [2, 0.4, 0.65], [3, 0.6, 0.7]] as const) {
    let sum = 0;
    const seen = new Set<number>();
    for (let i = channel; i < texels.length; i += 4) {
      sum += texels[i] ?? 0;
      seen.add(texels[i] ?? 0);
    }
    const mean = sum / (TERRAZZO_SIDE * TERRAZZO_SIDE) / 255;
    expect(mean, String(channel)).toBeGreaterThan(low);
    expect(mean, String(channel)).toBeLessThan(high);
    expect(seen.size, String(channel)).toBeGreaterThan(60);
  }
});

it('meets itself at its edges as evenly as it runs on inside', () => {
  const last = TERRAZZO_SIDE - 1;
  // Its stones and clouds are laid in cells, so the lines to compare with are those between other cells.
  const cells = [128, 256, 384, 512, 640, 768, 896];
  for (const channel of [0, 1, 2, 3]) {
    for (const down of [false, true]) {
      const inside = cells.map((c) => step(channel, c - 1, c, down));
      const mean = inside.reduce((sum, v) => sum + v, 0) / inside.length;
      expect(step(channel, last, 0, down), String([channel, down])).toBeLessThan(1.35 * mean + 0.5);
    }
  }
});
