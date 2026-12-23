/**
 * The two corridors that the owner chose to open between gallery 304 and the long rooms (docs/work/15_vaux-fronts/plan.md, 2026-11-04), with what now stands in
 * them: they stay open to a visitor. The south one leads through the doorway from San Gemini, 1.05 m wide and 2.04 m high (docs/research/interior-images.md
 * #186), the north one through a plain casing. The wall's own openings, 1.78 m wide and 4 m high, are ../core/vaux-fronts.test.ts's to hold.
 */
import { Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { medievalHallSteps } from '../core/later.js';
import { MAIN } from '../hunt/dims.js';
import { eastCorridor } from './building.js';

/** Clear either side of a corridor's middle, and over the main floor. */
const WAYS = [{ side: -1, half: 0.5, high: 2 }, { side: 1, half: 0.84, high: 2.25 }] as const;

describe('the ways between gallery 304 and the long rooms', () => {
  it('stay open through their casings and the doorway from San Gemini', () => {
    const step = medievalHallSteps.find((s) => s.id === 'medieval-galleries');
    if (step === undefined) throw new Error('no such step');
    const scene = collectStep(step).pieces.map((p) => { const mesh = new Mesh(p.geometry, p.material); mesh.applyMatrix4(p.matrix); mesh.updateMatrixWorld(true); return mesh; });
    const seen = (x: number, y: number): string[] => ([[-70, 1], [-64.5, -1]] as const).flatMap(([z, way]) =>
      new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, way), 0, 5.5).intersectObjects(scene, false).slice(0, 1).map((hit) => `(${x.toFixed(2)}, ${y.toFixed(2)}) at Z ${hit.point.z.toFixed(2)}`));
    for (const { side, half, high } of WAYS) {
      const [a, b] = eastCorridor(side);
      const blocked: string[] = [];
      for (let i = 0; i <= 10; i += 1) for (let y = 0.05; y <= high; y += 0.1) blocked.push(...seen((a + b) / 2 + half * (i / 5 - 1), MAIN + y));
      expect(blocked, `the ${side < 0 ? 'south' : 'north'} way`).toEqual([]);
      // The rays do meet what stands beside it.
      expect(seen((a + b) / 2 + (side < 0 ? 0.6 : 0.95), MAIN + 1).length, 'its side').toBeGreaterThan(0);
    }
  });
});
