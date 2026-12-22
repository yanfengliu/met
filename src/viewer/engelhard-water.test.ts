/** The ballistic parcels, the visible airborne drops and the short
 * impact sheets use the same time in seconds and the same impact point. */
import { Matrix4, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { makeJets, POOL_START } from '../model/roche-north/fountain-flow.js';
import { COURT_WATER } from '../model/roche-north/plan.js';
import { EngelhardWater } from './engelhard-water.js';
import { PoolCrowns } from './pool-crowns.js';
import { PoolSpray } from './pool-spray.js';

describe('water on the display layer', () => {
  it('raises a local sheet only at an energetic impact, then retires it', () => {
    const at = new Vector3(65.14, COURT_WATER, -114.7);
    const rim = new PoolCrowns(new MeshBasicMaterial());
    rim.add(at, .002, 0, 4, .008);
    rim.add(at, .005, 0, 4, .05);
    rim.upload();
    expect(rim.mesh.geometry.drawRange.count).toBe(0);
    const inspect = (t: number) => {
      rim.count = 0;
      rim.add(at, .005, .456, 4, t);
      rim.upload();
      expect(rim.count).toBe(1);
      const g = rim.mesh.geometry;
      const p = g.getAttribute('position'), crest = g.getAttribute('crest');
      const used = Math.max(...Array.from(g.index?.array.slice(0, g.drawRange.count) ?? [])) + 1;
      let height = 0, light = 0, radius = 0;
      for (let i = 0; i < used; i++) {
        const v = new Vector3().fromBufferAttribute(p, i).sub(at);
        height = Math.max(height, v.y);
        radius = Math.max(radius, Math.hypot(v.x, v.z));
        light = Math.max(light, crest.getX(i));
      }
      return { height, light, radius };
    };
    const hit = inspect(0), peak = inspect(.01), last = inspect(.043);
    expect(hit.height).toBeLessThan(.000001);
    expect(hit.light).toBe(0);
    expect(peak.height).toBeGreaterThan(.011);
    expect(peak.height).toBeLessThan(.025);
    expect(peak.light).toBeGreaterThan(.8);
    expect(last.radius).toBeGreaterThan(peak.radius);
    expect(last.radius).toBeLessThan(.055);
    expect(last.height).toBeLessThan(.0001);
    expect(last.light).toBeLessThan(.01);
  });

  it('fits the drop and impact buffers up to maximum pressure and replays every instance', () => {
    const instance = new Matrix4();
    for (const gain of [0, .00001, .25, 1, 1.25]) {
      const spray = new PoolSpray(makeJets(gain));
      const count = (seconds: number): number => {
        spray.update(seconds);
        if (spray.drops.count > spray.drops.instanceMatrix.count) throw new Error('Too many parcels');
        return spray.drops.count;
      };
      const initial = count(POOL_START);
      const poses = spray.drops.instanceMatrix.array.slice(0, 16 * initial);
      for (let i = 0; i < 37; i++) {
        const n = count(POOL_START + i / 8);
        if (gain >= 1) expect(n).toBeGreaterThan(250);
        if (!gain) expect(n).toBe(0);
        for (let j = 0; j < n; j++) {
          spray.drops.getMatrixAt(j, instance);
          if (!(instance.determinant() > 0) || !instance.elements.every(Number.isFinite)) throw new Error('Malformed parcel');
        }
      }
      expect(count(POOL_START)).toBe(initial);
      expect(spray.drops.instanceMatrix.array.slice(0, 16 * initial).every((v, i) => v === poses[i])).toBe(true);
    }
  });

  it('allocates on approach, pauses for the section and off camera, and resumes at the same instant', () => {
    const scene = new Scene(), layer = new EngelhardWater(scene, true);
    const camera = new PerspectiveCamera(55, 16 / 9, .01, 200);
    camera.position.set(67, 5.71, -115.54);
    camera.lookAt(92, 5.7, -115.54);
    expect(layer.frame(camera, false, .5)).toBe(false);
    expect(layer.facts).toBeNull();
    camera.lookAt(64.5, 4.9, -115.54);
    expect(layer.frame(camera, false, .5)).toBe(true);
    expect(layer.facts).toMatchObject({ visible: true, time: POOL_START, jets: 7 });
    expect(layer.frame(camera, false, .25)).toBe(true);
    const saved = layer.facts;
    expect(saved?.time).toBe(POOL_START + .25);
    expect(layer.frame(camera, true, 1)).toBe(true);
    expect(scene.children.every(c => !c.visible)).toBe(true);
    camera.lookAt(92, 5.7, -115.54);
    expect(layer.frame(camera, false, 1)).toBe(false);
    camera.lookAt(64.5, 4.9, -115.54);
    expect(layer.frame(camera, false, 1)).toBe(true);
    expect(layer.facts).toEqual(saved);
    expect(scene.children.every(c => c.visible)).toBe(true);
  });
});
