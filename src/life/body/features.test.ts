/** Facial contours in millimetres, including the profile on the actual
 * head rows. Check the eye openings separately from the surrounding bone. */
import { describe, expect, it } from 'vitest';

import { FACES } from '../cast/faces.js';
import { PLAIN, facePoint } from './face.js';
import type { Face } from './face.js';
import { EYE_X, opening, relief, tint } from './features.js';

function profile(row: number, face: Face): number {
  const p = new Float64Array(3);
  facePoint(row, 0, face, p);
  return p[2] ?? NaN;
}

describe('visitor face contours', () => {
  it('lets the ridge meet the forehead without a sharp cutoff just above the eyebrows', () => {
    for (const { face } of Object.values(FACES)) {
      const at = (y: number) => relief(0, y, face);
      // Adjacent slopes over a 2 mm patch may turn by about four degrees.
      const bend = Math.abs(at(25) - 2 * at(26) + at(27));
      expect(bend).toBeLessThan(0.07);
    }
  });

  it('rounds the nose tip across the two columns beside the ridge', () => {
    // About 5 mm from the ridge to the next column here. A pointed tip
    // lost more than 3 mm of height within this first interval alone.
    const tip = relief(0, -39, PLAIN), beside = relief(5, -39, PLAIN);
    expect(tip).toBeGreaterThan(16);
    expect(tip - beside).toBeGreaterThan(0);
    expect(tip - beside).toBeLessThan(2);
    expect(beside - relief(10, -39, PLAIN)).toBeGreaterThan(tip - beside);
  });

  it('supports the resting lips in front of the chin on the adult heads', () => {
    for (const [name, { face }] of Object.entries(FACES)) {
      if (name === 'child') continue;
      // Front of the mouth and chin loops, at y −70 mm and −103 mm.
      const lips = profile(41, face), chin = profile(48, face);
      expect(lips - chin, name).toBeGreaterThan(2);
      expect(lips, name).toBeLessThan(profile(33, face));
    }
  });

  it('keeps the cheek bias small and reverses it with the nose', () => {
    const left = { ...PLAIN, balance: 0.7 }, right = { ...PLAIN, balance: -0.7 };
    for (const [x, y] of [[33, -45], [5, -39]] as const) {
      const a = relief(x, y, left), b = relief(-x, y, left);
      expect(a).toBeCloseTo(relief(-x, y, right), 8);
      expect(Math.abs(a - b)).toBeGreaterThan(0.1);
      expect(Math.abs(a - b)).toBeLessThan(2);
    }
  });

  it('keeps the two lid boundaries on the opening used to draw a blink', () => {
    const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
    for (const { face } of Object.values(FACES)) {
      const [over, under] = opening(face);
      for (const x of [EYE_X, -EYE_X]) {
        expect(tint(x, 0.3, 65, face, 0.5, paint).eye).toBe(1);
        for (const y of [0.3 + over, 0.3 - under]) expect(tint(x, y, 65, face, 0.5, paint).eye).toBeCloseTo(0.5, 8);
      }
    }
  });
});
