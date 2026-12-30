/** The tip must still follow a wide or narrow nose and the higher position on a child's face. */
import { expect, it } from 'vitest';
import { facePoint } from '../body/face.js';
import { headFrame } from '../body/head.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import type { FaceName } from '../cast/faces.js';
import { LOOK, writeLook } from '../cast/guise.js';
import { figureOf } from '../wear/figures.js';
import { SLOTS } from './slots.js';

it('puts the shadow caster just under the tip of each nose', () => {
  const visitor = company().members[0]?.guise;
  if (!visitor) throw Error('Missing visitor');
  const table = new Float32Array(LOOK * 12).fill(-1);
  const point = new Float64Array(3);
  for (const name of Object.keys(FACES) as FaceName[]) {
    const { face, figure } = FACES[name];
    const { eyes, scale } = headFrame(figureOf(figure).body);
    writeLook({ ...visitor, face: name }, table, LOOK * 4);
    const start = LOOK * 4 + SLOTS * 8 + 12;
    const [y, z, mm, width, side, high, front, ridge] = table.slice(start, start + 8);
    expect(y).toBeCloseTo(eyes[1], 6);
    expect(z).toBeCloseTo(eyes[2], 6);
    expect(mm).toBeCloseTo(1000 / scale, 3);
    expect(width).toBeCloseTo(face.noseWide, 6);
    expect(side).toBeCloseTo(face.balance, 6);
    expect(table[LOOK * 8]).toBe(-1);
    facePoint(27, 0, face, point, 'skin');
    expect(ridge).toBeCloseTo(point[2] ?? NaN, 4);
    let depth = 0, up = 0;
    for (let row = 30; row <= 36; row += 0.125) {
      for (let col = -2; col <= 2; col += 0.25) {
        facePoint(row, col / 48, face, point, 'skin');
        if ((point[2] ?? 0) > depth) {
          depth = point[2] ?? 0;
          up = point[1] ?? 0;
        }
      }
    }
    // Within the turn of the tip, before it rolls down to the septum.
    expect(Math.abs((high ?? NaN) - up)).toBeLessThan(1.3);
    expect((front ?? NaN) - depth).toBeGreaterThan(-0.45);
    expect(front).toBeLessThan(depth);
  }
});
