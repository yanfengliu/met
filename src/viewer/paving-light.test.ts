/** An ideal mirror must keep the foot in contact in any camera and
 * reject geometry below the reflecting plane (including the next level). */
import { PerspectiveCamera, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { MAIN_FLOOR_Y } from '../model/frame.js';
import { COURT_WATER, TERRACE_Y } from '../model/roche-north/plan.js';
import { reflectedView } from './pool-light.js';

for (const level of [MAIN_FLOOR_Y, COURT_WATER + .001, TERRACE_Y]) {
  it(`preserves the plinth contact, even after the visitor turns, at ${String(level)} m`, () => {
    const mirror = new PerspectiveCamera(), eye = new PerspectiveCamera(60, 16 / 9, .03, 200);
    const contact = new Vector3(-63, level, -15.5);
    for (const [dx, dy, dz] of [[1, 1.64, -2.42], [-1.3, 2.2, -8], [4, .23, 2]] as const) {
      eye.position.set(dx, dy, dz).add(contact);
      eye.lookAt(contact);
      eye.updateMatrixWorld();
      const before = eye.matrixWorld.clone();
      expect(reflectedView(eye, mirror, level)).toBe(true);
      expect(eye.matrixWorld.equals(before)).toBe(true);
      expect(mirror.position.y).toBeCloseTo(level - dy, 10);
      const v = contact.clone().project(mirror);
      expect(v.z).toBeCloseTo(-1, 9);
      expect(v.y).toBeCloseTo(0, 9);
      const edge = contact.clone().add(new Vector3(.176, 0, .22));
      const reflected = edge.clone().project(mirror), screen = edge.clone().project(eye);
      expect(reflected.x).toBeCloseTo(screen.x, 9);
      expect(reflected.y).toBeCloseTo(-screen.y, 9);
      expect(contact.clone().setY(level - .01).project(mirror).z).toBeLessThan(-1);
      expect(contact.clone().setY(level + .01).project(mirror).z).toBeGreaterThan(-1);
    }
  });
}

it('recovers from an eye on the plane or looking into the skylight, including a move between levels', () => {
  const mirror = new PerspectiveCamera(), eye = new PerspectiveCamera(60, 16 / 9, .03, 200);
  eye.position.set(80, MAIN_FLOOR_Y, -117);
  eye.lookAt(86, TERRACE_Y, -115);
  expect(reflectedView(eye, mirror, MAIN_FLOOR_Y)).toBe(false);
  expect(reflectedView(eye, mirror, TERRACE_Y)).toBe(true);
  eye.position.y += 1.6;
  eye.lookAt(80.01, 25, -117);
  expect(reflectedView(eye, mirror, TERRACE_Y)).toBe(false);
  eye.lookAt(87, TERRACE_Y, -115);
  expect(reflectedView(eye, mirror, MAIN_FLOOR_Y)).toBe(true);
  expect(mirror.projectionMatrix.elements.every(Number.isFinite)).toBe(true);
});
