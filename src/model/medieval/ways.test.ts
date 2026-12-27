/**
 * The two corridors that the owner chose to open between gallery 304 and the long rooms (docs/work/15_vaux-fronts/plan.md, 2026-11-04), with what now stands in
 * them: they stay open to a visitor. The south one leads through the doorway from San Gemini, 1.05 m wide and 2.04 m high (docs/research/interior-images.md
 * #186), the north one through a plain casing. The wall's own openings, 1.78 m wide and 4 m high, are ../core/vaux-fronts.test.ts's to hold.
 */
import { Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { medievalHallSteps } from '../core/later.js';
import { PLACED } from '../galleries/placed.js';
import { MAIN } from '../hunt/dims.js';
import { sideWalls, steps } from '../hunt/stair-walls.js';
import { roomStuff } from './stuff.js';
import { FLOOR } from './tones.js';
import { ON_SHELF, ON_TABLE } from './works.js';
import { eastCorridor } from './building.js';

/** Clear either side of a corridor's middle, and over the main floor. */
const WAYS = [{ side: -1, half: 0.5, high: 2 }, { side: 1, half: 0.84, high: 2.25 }] as const;

function rooms(): Mesh[] {
  const step = medievalHallSteps.find((s) => s.id === 'medieval-galleries');
  if (step === undefined) throw new Error('no such step');
  return collectStep(step).pieces.map((p) => { const mesh = new Mesh(p.geometry, p.material); mesh.applyMatrix4(p.matrix); mesh.updateMatrixWorld(true); return mesh; });
}

// The floor map joins 303 to 302 along a curve from (±2.57, −56.13) to (0, −53.8). A ray above the screen
// and under the crypt vault sees the two faces of one wall. At the old position they were nearly six metres apart.
it('fits the apse and its screen against the crypt under the upper flight', () => {
  const scene = [...rooms(), new Mesh(steps()), new Mesh(sideWalls())];
  for (const [x, z] of [[-3, -56.13], [-1.8, -54.45], [0, -53.8], [1.8, -54.45], [3, -56.13]] as const) {
    const face = (from: number, sign: number): number =>
      new Raycaster(new Vector3(x, FLOOR + 2.96, from), new Vector3(0, 0, sign), 0, 8.5).intersectObjects(scene, false)[0]?.point.z ?? Number.NaN;
    const [apse, crypt] = [face(-61.5, 1), face(-52.7, -1)];
    expect(crypt).toBeCloseTo(z, 1);
    expect(crypt - apse).toBeGreaterThan(0.1);
    expect(crypt - apse).toBeLessThan(0.5);
  }
  // The vault runs into the half dome. Neither the crypt's two brick dividers nor the stair above cut into it.
  for (const [x, z, height] of [[0, -58, 6.15], [-1.21, -55.2, 4.75], [1.21, -55.2, 4.75]] as const) {
    const hit = new Raycaster(new Vector3(x, FLOOR + 2.4, z), new Vector3(0, 1, 0), 0, 4).intersectObjects(scene, false)[0];
    expect(hit?.point.y).toBeCloseTo(FLOOR + height, 1);
  }
  const fittings = scene.filter((m) => m.material === roomStuff);
  for (const id of [...ON_SHELF, ...ON_TABLE]) {
    const at = PLACED.find((p) => p.id === id);
    if (!at) throw new Error('Missing display ' + String(id));
    const support = new Raycaster(new Vector3(at.x, at.floor + 0.05, at.z), new Vector3(0, -1, 0), 0, 0.1).intersectObjects(fittings, false)[0];
    expect(support?.point.y, String(id)).toBeCloseTo(at.floor, 4);
  }
});

describe('the ways between gallery 304 and the long rooms', () => {
  it('stay open through their casings and the doorway from San Gemini', () => {
    const scene = rooms();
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
