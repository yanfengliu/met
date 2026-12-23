/** The hall floor's mirror (./hall-mirror.ts): where it works, and that the floor's own strips stay out of its picture while everything standing on it stays put. */
import { PerspectiveCamera, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { MAIN_FLOOR_Y } from '../model/frame.js';
import { GRINDS, hallMirror } from '../model/hunt/floor-gloss.js';
import { HALL_WEST_Z, HALL_X, NAVE_MID_Z } from '../model/hunt/dims.js';
import { HallMirror } from './hall-mirror.js';
import { reflectedView } from './pool-light.js';
import { COARSE, FINE } from './stone-lobe.js';

const at = (x: number, y: number, z: number): number => HallMirror.strength(new Vector3(x, MAIN_FLOOR_Y + y, z));

it('mirrors for a visitor anywhere in the hall and on its balcony, and for nobody out on the avenue or upstairs', () => {
  for (const x of [-HALL_X + 1, 0, HALL_X - 1]) for (const z of [HALL_WEST_Z + 1, NAVE_MID_Z, -2]) {
    expect(at(x, 1.6, z)).toBe(1);
    expect(at(x, 8.46, z)).toBe(1);
  }
  expect(at(0, 1.2, 12)).toBe(0);
  expect(at(0, 1.6, HALL_WEST_Z - 12)).toBe(0);
  expect(at(0, 0, NAVE_MID_Z)).toBe(0);
  expect(at(0, -3, NAVE_MID_Z)).toBe(0);
});

it('comes and goes smoothly as a visitor walks in through the doors', () => {
  let before = at(0, 1.6, 12);
  for (let z = 12; z > -4; z -= 0.05) {
    const now = at(0, 1.6, z);
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now - before).toBeLessThan(0.02);
    before = now;
  }
  expect(before).toBe(1);
});

it('leaves out what stands lower than its clearance and keeps the rest where a plain mirror shows it', () => {
  const eye = new PerspectiveCamera(60, 16 / 9, 0.03, 200);
  eye.position.set(3, MAIN_FLOOR_Y + 1.6, -20);
  eye.lookAt(-2, MAIN_FLOOR_Y, -9);
  eye.updateMatrixWorld();
  const plain = new PerspectiveCamera();
  const lifted = new PerspectiveCamera();
  expect(reflectedView(eye, plain, MAIN_FLOOR_Y)).toBe(true);
  expect(reflectedView(eye, lifted, MAIN_FLOOR_Y, 0.012)).toBe(true);
  const strip = new Vector3(-2, MAIN_FLOOR_Y + 0.011, -9);
  expect(strip.clone().project(plain).z).toBeGreaterThan(-1);
  expect(strip.clone().project(lifted).z).toBeLessThan(-1);
  const shoe = new Vector3(-2, MAIN_FLOOR_Y + 0.05, -9);
  expect(shoe.clone().project(lifted).z).toBeGreaterThan(-1);
  for (const axis of ['x', 'y'] as const) expect(shoe.clone().project(lifted)[axis]).toBeCloseTo(shoe.clone().project(plain)[axis], 9);
});

it('tells the floor the grinds its pictures were filtered for, and is off until a page draws one', () => {
  expect(GRINDS[0]).toBeCloseTo(FINE ** 2, 9);
  expect(GRINDS[1]).toBeCloseTo(COARSE ** 2, 9);
  expect(hallMirror.strength.value).toBe(0);
});
