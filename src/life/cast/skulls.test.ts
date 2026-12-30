/** The same portrait and hat can recur. Changing height alone must not be all that distinguishes the heads. */
import { expect, it } from 'vitest';
import { facePoint } from '../body/face.js';
import { B } from '../rig/skeleton.js';
import { Rig, SKIN } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { company } from './company.js';
import { FACES } from './faces.js';
import type { FaceName } from './faces.js';

/** Breadth above the ears and length at the brow, excluding the nose. Millimetres. */
function measure(name: FaceName): readonly [number, number] {
  const { face, figure } = FACES[name], k = figure === 'man' ? 1 : 0.945;
  const xyz = new Float64Array(3);
  let half = 0, brow = 0, back = 0;
  for (let row = 0; row < 49; row++) {
    for (let col = 0; col < 48; col++) {
      facePoint(row, col / 48, face, xyz, 'skin');
      const [x = 0, y = 0, z = 0] = xyz;
      if (y < -80) continue;
      half = Math.max(half, x);
      if (y > 7) brow = Math.max(brow, z);
      back = Math.min(back, z);
    }
  }
  return [2 * k * half, k * (brow - back)];
}

function population(sample: number[], centre: number, spread: number): void {
  const mean = sample.reduce((sum, x) => sum + x, 0) / sample.length;
  const sd = Math.sqrt(sample.reduce((sum, x) => sum + (x - mean) ** 2, 0) / sample.length);
  // Allow for the small cast, stylisation and the approximate landmarks on the sampled surfaces.
  expect(Math.abs(mean - centre)).toBeLessThan(4);
  expect(Math.abs(sd - spread)).toBeLessThan(1.7);
}

it('keeps a range of adult skulls under the hair without stretching the figure vertically', () => {
  const { members } = company();
  const measures = new Map<FaceName, readonly [number, number]>();
  const pose = new Float32Array(SKIN);
  const column = (i: number): number => Math.hypot(pose[i] ?? NaN, pose[i + 4] ?? NaN, pose[i + 8] ?? NaN);
  for (const figure of ['man', 'woman'] as const) {
    const rig = new Rig(figureOf(figure).body.figure);
    const breadth: number[] = [], length: number[] = [];
    for (const { guise: { face, build } } of members) {
      if (FACES[face].figure !== figure) continue;
      rig.pose(rig.bind, 0, 0, 0, build, pose, 0);
      const head = 12 * B.head, hair = 12 * B.hair;
      expect(pose.subarray(head, head + 12)).toEqual(pose.subarray(hair, hair + 12));
      expect(column(head + 1)).toBeCloseTo(build.size * build.head, 5);
      if (face === 'child') {
        expect(column(head)).toBeCloseTo(column(head + 1), 5);
        expect(column(head + 2)).toBeCloseTo(column(head + 1), 5);
        continue;
      }
      const pair = measures.get(face) ?? measure(face);
      measures.set(face, pair);
      breadth.push(pair[0] * column(head));
      length.push(pair[1] * column(head + 2));
    }
    // US adult survey, table 8. See docs/research/people.md.
    population(breadth, figure === 'man' ? 153 : 146.8, figure === 'man' ? 6 : 5.6);
    population(length, figure === 'man' ? 197.3 : 187.5, figure === 'man' ? 7.4 : 7.2);
  }
});
