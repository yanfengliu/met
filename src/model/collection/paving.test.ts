/** Measure the light field in the actual installation and in a controlled
 * experiment. Red is transmittance and green the light of the lamp. */
import { BoxGeometry, Matrix4 } from 'three';
import { expect, it } from 'vitest';

import { TERRACE_Y } from '../roche-north/plan.js';
import { BOUNDS, caster, installations } from './floor-casters.js';
import { pavingShade, SCALE } from './sculpture/paving-shade.js';
import type { FloorRect } from './sculpture/paving-shade.js';

function sample(r: FloorRect, data: Uint8Array, x: number, z: number, channel = 0): number {
  const i = Math.floor((x - r.x) * SCALE), j = Math.floor((z - r.z) * SCALE);
  return data[2 * (i + j * r.width) + channel] ?? -1;
}

it('turns the cast and the spill with the work, keeping the contact and the rest of the room fixed', () => {
  const r = { x: -3, z: -3, width: 192, height: 192 };
  const pieces = [caster({ geometry: new BoxGeometry(.46, 1.4, .46), matrix: new Matrix4().makeTranslation(0, .7, 0) })];
  const shade = (facing: number) => pavingShade(r, [{ x: 0, z: 0, floor: 0, facing, pieces }]);
  const north = shade(0), south = shade(Math.PI);
  const probe = (a: Uint8Array, x: number, z: number) => sample(r, a, x, z);
  expect(probe(north, 0, 0)).toBeLessThan(32);
  expect(probe(south, 0, 0)).toBe(probe(north, 0, 0));
  expect(probe(north, .56, -.48)).toBeLessThan(probe(south, .56, -.48) - 35);
  expect(probe(south, -.56, .48)).toBeLessThan(probe(north, -.56, .48) - 35);
  expect(sample(r, north, .56, -.48, 1)).toBeLessThan(sample(r, south, .56, -.48, 1));
  expect(probe(north, 2.8, 2.8)).toBe(255);
  expect(sample(r, north, 2.99, 0, 1)).toBe(0);
  expect(Buffer.compare(shade(0), north)).toBe(0);
});

it('keeps the Hamilton block, Warrior, both bank plinths and the standards seated even across the drop', () => {
  for (const room of ['greek', 'court'] as const) {
    const r = BOUNDS[room], works = installations(room);
    const field = pavingShade(r, works);
    const subjects = room === 'greek' ? works.filter(w => w.x === -79.54 || w.x === -66.32)
      : works.filter(w => w.floor === TERRACE_Y || w.x === 81.15);
    expect(subjects.length).toBeGreaterThanOrEqual(room === 'court' ? 4 : 2);
    for (const { x, z } of subjects) {
      expect(sample(r, field, x, z)).toBeGreaterThan(0);
      expect(sample(r, field, x, z)).toBeLessThan(35);
      expect(sample(r, field, x, z, 1)).toBeGreaterThan(230);
    }
  }
});
