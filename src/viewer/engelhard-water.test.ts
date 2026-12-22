/** Meter-scale correspondences for the reflected eye, then the live
 * layer's clock and visibility. Pixel and input tests run in Chrome. */
import { PerspectiveCamera, Scene, Vector3, Vector4 } from 'three';
import { describe, expect, it } from 'vitest';
import { COURT_WATER } from '../model/roche-north/plan.js';
import { EngelhardWater } from './engelhard-water.js';
import { reflectedView } from './pool-light.js';

const level = COURT_WATER + .001;
const centre = new Vector3(64.5, level, -115.54);
function view(x: number, y: number, z: number): PerspectiveCamera {
  const eye = new PerspectiveCamera(45, 16 / 9, .1, 1e4);
  eye.position.set(x, y, z);
  eye.lookAt(centre);
  eye.updateMatrixWorld();
  return eye;
}

describe('Engelhard Court reflected in the sculpture pool', () => {
  it('maps the same water points into the two views and clips the submerged room', () => {
    const reflected = new PerspectiveCamera();
    for (const eye of [view(60.4, 5.75, -115.55), view(66.43, 5.32, -110.78), view(64.5, 13, -115.54),
      view(62.7, 4.47, -116)]) {
      expect(reflectedView(eye, reflected)).toBe(true);
      expect(reflected.position.y).toBeCloseTo(2 * level - eye.position.y, 8);
      const forward = eye.getWorldDirection(new Vector3());
      // Height is reflected. The vertical screen coordinate is flipped.
      for (const [x, z] of [[0, 0], [.41, -.27], [-.49, .33]] as const) {
        const p = centre.clone().add(new Vector3(x, 0, z));
        const q = p.clone().project(eye);
        const mirror = p.clone().project(reflected);
        expect(mirror.x).toBeCloseTo(q.x, 6);
        expect(mirror.y).toBeCloseTo(-q.y, 6);
        expect(mirror.z).toBeCloseTo(-1, 6);
        const depth = (dy: number): number => {
          const clip = new Vector4(p.x, p.y + dy, p.z, 1)
            .applyMatrix4(reflected.matrixWorldInverse).applyMatrix4(reflected.projectionMatrix);
          return clip.z + clip.w;
        };
        expect(depth(.01)).toBeGreaterThan(0);
        expect(depth(-.01)).toBeLessThan(0);
      }
      expect(eye.getWorldDirection(new Vector3()).distanceTo(forward)).toBe(0);
    }
  });

  it('skips the mirror when looking away or standing in the sheet', () => {
    const mirror = new PerspectiveCamera(), eye = view(61, 5.7, -115);
    eye.lookAt(61, 7, -115);
    expect(reflectedView(eye, mirror)).toBe(false);
    expect(reflectedView(view(64, level, -114), mirror)).toBe(false);
    expect(mirror.projectionMatrix.elements.every(Number.isFinite)).toBe(true);
  });

  it('allocates once, advances only when visible and resumes without adding hidden time', () => {
    const court = new Scene();
    const layer = new EngelhardWater(court, true);
    const here = view(61, 5.75, -115), elsewhere = view(-70, 5.71, -15);
    expect(layer.frame(elsewhere, false, .2)).toBe(false);
    expect(layer.frame(here, true, .2)).toBe(false);
    expect(layer.facts).toBeNull();
    expect(court.children).toHaveLength(0);
    expect(layer.frame(here, false, .2)).toBe(true);
    const start = layer.facts;
    expect(start).toMatchObject({ jets: 7, time: 7.25, visible: true });
    expect(start?.drops).toBeGreaterThan(190);
    expect(layer.frame(here, false, 0)).toBe(false);
    expect(layer.facts).toEqual(start);
    expect(layer.frame(here, false, .25)).toBe(true);
    expect(layer.facts?.time).toBe(7.5);
    const away = here.clone();
    away.lookAt(59, 5.75, -115);
    expect(layer.frame(away, false, .25)).toBe(true);
    expect(layer.facts?.visible).toBe(false);
    expect(court.children.every(child => !child.visible)).toBe(true);
    expect(layer.frame(elsewhere, false, .25)).toBe(false);
    expect(layer.frame(here, false, .25)).toBe(true);
    expect(layer.facts?.time).toBe(7.5);
    expect(court.children).toHaveLength(2);
    expect(court.children.every(child => child.visible)).toBe(true);
    expect(layer.frame(here, true, .25)).toBe(true);
    expect(layer.facts?.visible).toBe(false);
  });
});
