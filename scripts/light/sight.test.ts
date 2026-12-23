import { describe, expect, it } from 'vitest';

import { Views, fitBox } from './sight.js';

const REACH = 1.5;
const wide = (): Float32Array => new Float32Array(6).fill(REACH);

describe('what a probe answers for', () => {
  it('ends between the points it sees and those behind the wall', () => {
    const views = new Views(64);
    for (let i = 1; i <= 9; i += 1) views.add(i / 10, 0.05, -0.05, i <= 4, 1);
    const box = wide();
    fitBox(views, box, 0, REACH);
    expect(box[1]).toBeGreaterThanOrEqual(0.4);
    expect(box[1]).toBeLessThan(0.5);
    expect([box[0], box[2], box[3], box[4], box[5]]).toEqual([REACH, REACH, REACH, REACH, REACH].map((v) => Math.fround(v)));
  });
  it('goes past the first surface only for points it sees there', () => {
    const views = new Views(8);
    views.add(0.2, 0, 0, true, 1);
    const box = Float32Array.from([REACH, 0.5, REACH, REACH, REACH, REACH]);
    fitBox(views, box, 0, REACH);
    expect(box[1]).toBeCloseTo(0.5, 5);
    views.add(0.9, 0, 0, true, 1);
    fitBox(views, box, 0, REACH);
    expect(box[1]).toBeCloseTo(0.9, 5);
  });
  it('gives up points it sees rather than claim one behind a slanting wall, and never shrinks to nothing', () => {
    const views = new Views(512);
    // A wall across the corner: what lies past x + z = 0.6 is hidden.
    for (let i = 0; i < 12; i += 1) for (let j = 0; j < 12; j += 1) views.add(i / 12, 0, j / 12, i + j < 7.2, 1);
    const box = wide();
    fitBox(views, box, 0, REACH);
    let claimed = 0;
    let wrong = 0;
    for (let k = 0; k < views.count; k += 1) {
      const x = views.offsets[3 * k] ?? 0;
      const z = views.offsets[3 * k + 2] ?? 0;
      if (x > (box[1] ?? 0) || z > (box[5] ?? 0)) continue;
      claimed += 1;
      if (views.seen[k] === 0) wrong += 1;
    }
    expect(claimed).toBeGreaterThan(12);
    expect(wrong / claimed).toBeLessThan(0.08);
    expect(Math.min(...box)).toBeGreaterThan(0);
  });
});
