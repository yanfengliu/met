/** A forearm carries the ribbing even when the hand bends. Past the wrist the palm used to cut a notch in one side and leave the other side open. */
import { expect, it } from 'vitest';
import { handFrame } from '../body/hand.js';
import type { V3 } from '../rig/skeleton.js';
import { figureOf } from './figures.js';
import { idAt } from './pattern.js';
import { makeTop, TOPS } from './wardrobe.js';

it.each(['sweatM', 'hoodieM'] as const)('keeps both ends of %s over the wrist skin, clear of the bending palm', (name) => {
  const { x, sleeves } = makeTop(name).hung, { body } = figureOf(TOPS[name].body);
  const hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  for (const side of [0, 1] as const) {
    const { wrist, along } = handFrame(body, side), sleeve = sleeves[side];
    const rim = (j: number): V3 => {
      const k = idAt(sleeve, sleeve.rows - 1, j) * 3;
      return [x[k] ?? NaN, x[k + 1] ?? NaN, x[k + 2] ?? NaN];
    };
    // The hand skin starts 12 mm before the joint. Leave room for the turned edge before the joint itself.
    for (let j = 0; j < sleeve.cols; j++) {
      const p = rim(j), back = (wrist[0] - p[0]) * along[0] + (wrist[1] - p[1]) * along[1] + (wrist[2] - p[2]) * along[2];
      expect(back).toBeGreaterThan(0.003);
      expect(back).toBeLessThan(0.012);
    }
    // The finest mesh turns 3 mm of fabric under. At coarser levels check the straight spans between the remaining points as well.
    for (const step of [1, 2, 4]) {
      let min = Infinity, max = -Infinity;
      for (let j = 0; j < sleeve.cols; j += step) {
        const a = rim(j), b = rim(j + step);
        for (const t of [0, 0.25, 0.5, 0.75]) {
          const { d } = body.forearm[side].hit(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2]), hit);
          min = Math.min(min, d);
          max = Math.max(max, d);
        }
      }
      expect(min).toBeLessThanOrEqual(max);
      expect(min).toBeGreaterThan(step === 1 ? 0.003 : 0);
      expect(max).toBeLessThan(0.008);
    }
  }
});
