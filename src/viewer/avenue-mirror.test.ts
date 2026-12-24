/** The avenue's picture and the glass that looks into it have to agree on where in it a point of the street lies: the camera is here, the glass's own reckoning in ../model/avenue-glass.ts. */
import { FogExp2, Group, Scene, Vector3 } from 'three';
import type { WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { AVENUE_VIEW, avenuePicture } from '../model/avenue-glass.js';
import { avenueCamera, AvenueMirror } from './avenue-mirror.js';

const { eye, line, x, y, near, far } = AVENUE_VIEW;

/** `avenueSpot` and `avenueReach` of the glass's shader, in numbers. */
const spot = (at: Vector3): [number, number] => {
  const out = (line - eye[2]) / Math.max(at.z - eye[2], 0.5);
  const [u, v] = [eye[0] + (at.x - eye[0]) * out, eye[1] + (at.y - eye[1]) * out];
  return [(x - u) / (2 * x), (v - y[0]) / (y[1] - y[0])];
};
const reach = (depth: number): number => eye[2] + (near * far) / (far - depth * (far - near));

describe('the picture of the avenue', () => {
  it('shows a point of the street where the glass looks for it, and tells how far off it stands', () => {
    const camera = avenueCamera();
    for (const at of [[0, 6.5, 51.9], [-27.8, 3.7, 51.9], [100, 60, 51.9], [-3, 12, 300], [6, 1.5, 20], [-1, 40, 900]] as const) {
      const point = new Vector3(...at);
      const seen = point.clone().project(camera);
      const [u, v] = spot(point);
      expect((seen.x + 1) / 2, `across, ${at.join(' ')}`).toBeCloseTo(u, 6);
      expect((seen.y + 1) / 2, `up, ${at.join(' ')}`).toBeCloseTo(v, 6);
      expect(reach((seen.z + 1) / 2) / at[2], `depth, ${at.join(' ')}`).toBeCloseTo(1, 3);
    }
  });

  it('holds the houses from end to end and foot to roof', () => {
    expect(spot(new Vector3(x, y[0], line))).toEqual([0, 0]);
    expect(spot(new Vector3(-x, y[1], line))).toEqual([1, 1]);
  });

  it('is taken once before the front and once more under the whole sky, without what moves, and leaves the scene as it was', () => {
    const scene = new Scene();
    const crowd = new Group();
    crowd.name = 'movers';
    scene.add(crowd);
    const fog = scene.fog = new FogExp2(0, 0.001);
    const taken: { crowd: boolean; fog: boolean; exposure: number; shown: number }[] = [];
    const renderer = {
      toneMappingExposure: 0.7,
      getRenderTarget: () => null,
      setRenderTarget: () => undefined,
      render(this: WebGLRenderer) {
        taken.push({ crowd: crowd.visible, fog: scene.fog !== null, exposure: this.toneMappingExposure, shown: avenuePicture.shown.value });
      },
    } as unknown as WebGLRenderer;
    const mirror = new AvenueMirror(scene);
    const outside = new Vector3(2, 5.6, 8);
    expect(mirror.take(renderer, new Vector3(0, 5.7, -17), true), 'from the hall').toBe(false);
    expect(mirror.take(renderer, outside, false)).toBe(true);
    expect(mirror.take(renderer, outside, false), 'while the clouds are painted').toBe(false);
    expect(mirror.take(renderer, outside, true)).toBe(true);
    expect(mirror.take(renderer, outside, true)).toBe(false);
    expect(taken).toEqual([{ crowd: false, fog: false, exposure: 0, shown: 0 }, { crowd: false, fog: false, exposure: 0, shown: 0 }]);
    expect([crowd.visible, scene.fog, renderer.toneMappingExposure, avenuePicture.shown.value]).toEqual([true, fog, 0.7, 1]);
  });
});
