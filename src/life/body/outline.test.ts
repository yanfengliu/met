/** At arm's length the bare crown read as a flat lid and the jaw ran straight from the cheek to the throat. */
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import type { Portrait } from '../cast/faces.js';
import { facePoint } from './face.js';
import type { Face } from './face.js';
import { FACE_COLS } from './head.js';

const raw = new Float64Array(3);
function point(face: Face, row: number, col: number, surface: 'skin' | 'guide' = 'skin'): Vector3 {
  facePoint(row, col / FACE_COLS, face, raw, surface);
  return new Vector3().fromArray(raw);
}

it('rounds the bare crown from the summit to each temple without a shelf', () => {
  const face = FACES.elder.face;
  // The third loop reaches about halfway out from the summit to either temple.
  const drop = point(face, 0, 16).y - point(face, 3, 16).y;
  expect(drop).toBeGreaterThan(7);
  expect(drop).toBeLessThan(12);
  let least = Infinity, most = 0;
  for (let col = 0; col < FACE_COLS; col++) {
    let p = point(face, 0, col), last = 0;
    for (let row = 1; row <= 12; row++) {
      const q = point(face, row, col);
      const slope = Math.atan2(p.y - q.y, Math.hypot(p.x - q.x, p.z - q.z));
      least = Math.min(least, slope - last);
      most = Math.max(most, slope - last);
      last = slope;
      p = q;
    }
  }
  expect(least).toBeGreaterThan(0);
  expect(most).toBeLessThan(Math.PI / 15);
});

it('keeps the visible skin against each haircut at its edge', () => {
  const portraits: readonly Portrait[] = Object.values(FACES);
  for (const { face, edge, bald = 0 } of portraits) {
    let gap = 0;
    for (let col = 0; col <= FACE_COLS / 2; col += 0.125) {
      const row = Math.max(bald, edge(col / FACE_COLS));
      gap = Math.max(gap, point(face, row, col).distanceTo(point(face, row, col, 'guide')));
    }
    expect(gap).toBeLessThan(0.2);
  }
});

it('turns the jaw under the ear and carries the chin in a three-quarter view', () => {
  for (const [name, { face }] of Object.entries(FACES)) {
    if (name === 'child') continue;
    for (const side of [-1, 1]) {
      // Project each loop straight on or at 45 degrees. The outline should stand out from the chord through its neighbours.
      const extent = (row: number, oblique = false): number => {
        let farthest = -Infinity;
        for (let col = 0; col <= FACE_COLS / 2; col++) {
          const p = point(face, row, side * col);
          farthest = Math.max(farthest, oblique ? (side * p.x + p.z) * Math.SQRT1_2 : side * p.x);
        }
        return farthest;
      };
      const jaw = extent(45) - (0.4 * extent(36) + 0.6 * extent(51));
      const chin = extent(48, true) - (extent(46, true) + extent(50, true)) / 2;
      expect(jaw, name).toBeGreaterThan(face.jaw >= 0.98 ? 1.5 : 0);
      expect(jaw, name).toBeLessThan(6.5);
      expect(chin, name).toBeGreaterThan(1);
      expect(chin, name).toBeLessThan(2.5);
    }
  }
});
