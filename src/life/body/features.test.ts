/** Facial contours in millimetres, including the profile on the actual
 * head rows. Check the eye openings separately from the surrounding bone. */
import { describe, expect, it } from 'vitest';

import { FACES } from '../cast/faces.js';
import { PLAIN, SHORT, facePoint } from './face.js';
import type { Face } from './face.js';
import { EYE_X, lipHeight, noseLift, opening, relief, tint } from './features.js';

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

  it('turns the lower lip up towards the light before it rolls back to the chin', () => {
    const p = new Float64Array(3);
    for (const [name, { face }] of Object.entries(FACES)) {
      // The seam dips 0.3 mm at the centre. Sample the continuous profile used by the shade sheet.
      const depth = (below: number): number => {
        const y = (lipHeight(face) - 0.3 - below) * (1 - SHORT * face.young);
        let top = 35, bottom = 48;
        for (let i = 0; i < 14; i++) {
          const row = (top + bottom) / 2;
          facePoint(row, 0, face, p);
          if ((p[1] ?? NaN) > y) top = row;
          else bottom = row;
        }
        return p[2] ?? NaN;
      };
      // An upward slope of 10 to 30 degrees over this strip, then back under the mouth.
      const rise = depth(2.4) - depth(1), span = 1.4 * (1 - SHORT * face.young);
      expect(rise, name).toBeGreaterThan(0.18 * span);
      expect(rise, name).toBeLessThan(0.58 * span);
      expect(depth(2.4) - depth(8), name).toBeGreaterThan(0.9);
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

  it('keeps the lower lashes lighter and lets lip colour taper over a few millimetres', () => {
    const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
    for (const { face } of Object.values(FACES)) {
      const [over, under] = opening(face);
      const above = tint(EYE_X, 0.4 + over, 65, face, 0.5, paint).hair;
      const below = tint(EYE_X, -under, 65, face, 0.5, paint).hair;
      expect(below).toBeGreaterThan(0);
      expect(below).toBeLessThan(0.4 * above);
    }
    // Along the centre of the lower lip a single millimetre used to take
    // away most of the tint, leaving a second dark line below the mouth.
    const pigment = (y: number): number => tint(0, y, 70, PLAIN, 0.5, paint).blood;
    let largest = 0;
    for (let y = -80; y < -71; y += 0.25) largest = Math.max(largest, Math.abs(pigment(y + 1) - pigment(y)));
    expect(largest).toBeLessThan(0.26);
    expect(pigment(-72) - pigment(-81)).toBeGreaterThan(0.4);
  });

  it('keeps the beard continuous across the jaw while leaving the lips clear', () => {
    const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
    for (const { face } of Object.values(FACES)) {
      if (face.beard === 0) continue;
      for (const [x, y, z] of [[0, -96, 78], [42, -85, 51], [-42, -85, 51]] as const) {
        const light = tint(x, y, z, face, -1, paint).hair;
        const dark = tint(x, y, z, face, 1, paint).hair;
        // The coarse grain can move the mix by less than ten percentage
        // points each way, even at opposite ends of its full range.
        expect(dark - light).toBeLessThan(0.2);
        expect(dark).toBeGreaterThan(light);
        expect((light + dark) / 2).toBeCloseTo(0.72 * face.beard, 5);
      }
      expect(tint(0, -70, 78, face, 1, paint).hair).toBe(0);
    }
  });

  it('keeps the eyebrow on its ridge with a continuous centre above the lashes', () => {
    const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
    for (const { face } of Object.values(FACES)) {
      const centres = [-EYE_X, EYE_X].map((x) => {
        const hair = (y: number, grain: number): number => tint(x, y, 65, face, grain, paint).hair;
        let sum = 0, first = 0;
        for (let y = 10; y <= 36; y += 0.5) {
          const cover = hair(y, 0);
          sum += cover;
          first += y * cover;
        }
        // The ridge in relief() is 18 mm above the pupil. Allow for its width and the arch.
        const centre = first / sum;
        expect(centre).toBeGreaterThan(15);
        expect(centre).toBeLessThan(22);
        expect(hair(centre, -1)).toBeGreaterThan(0.5);
        expect(hair(10, 1)).toBeLessThan(0.02);
        return centre;
      });
      // The two brows follow the same slight slant as the bone underneath.
      const slope = (centres[1] ?? 0) - (centres[0] ?? 0);
      expect(Math.sign(slope)).toBe(Math.sign(face.balance));
      expect(Math.abs(slope)).toBeLessThan(2);
    }
  });

  it('shades the lash line more than the fold and warms the inside corner of the eye', () => {
    const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
    for (const { face } of Object.values(FACES)) {
      const [over] = opening(face), y = over + 0.4;
      const root = tint(EYE_X, y, 65, face, 0, paint).hair;
      expect(root).toBeGreaterThan(0.58);
      expect(tint(EYE_X, y + 2.5, 65, face, 0, paint).hair).toBeLessThan(0.08 * root);
      const inner = tint(EYE_X - 14, -0.5, 65, face, 0, paint).blood;
      expect(inner).toBeGreaterThan(0.56);
      expect(tint(EYE_X + 14, 1.5, 65, face, 0, paint).blood).toBeLessThan(0.5 * inner);
    }
  });

  it('keeps each nostril dark inside and the septum and wings lit', () => {
    const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
    for (const { face } of Object.values(FACES)) {
      const y = -47.5 + noseLift(face);
      for (const side of [-1, 1]) {
        const x = side * 7.65 * face.noseWide + 1.3 * face.balance * Math.exp(-((9.5 / 19) ** 2));
        const depth = tint(x, y, 73, face, 0, paint).shade;
        expect(depth).toBeLessThan(0.1 + 0.18 * face.young);
        expect(tint(x, y + 4, 73, face, 0, paint).shade).toBeGreaterThan(0.9);
        expect(tint(x, y - 4, 73, face, 0, paint).shade).toBeGreaterThan(0.9);
      }
      expect(tint(0, y, 73, face, 0, paint).shade).toBeGreaterThan(0.91);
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
