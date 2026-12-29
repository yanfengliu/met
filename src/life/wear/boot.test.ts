/** On the front steps the ankle showed through both sides of a black boot. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { makeParts } from '../cast/parts.js';
import { SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { B, RIGHT_LEG } from '../rig/skeleton.js';
import { figureOf } from './figures.js';

/** Depth of the first leather and skin surfaces seen from the side, in the build pose. */
function depths(mesh: Mesh, ray: Ray): readonly [number, number] {
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  let leather = Infinity, skin = Infinity;
  for (let i = 0; i < mesh.index.length; i += 3) {
    const v = mesh.index[i] ?? 0;
    a.fromArray(mesh.position, v * 3);
    b.fromArray(mesh.position, (mesh.index[i + 1] ?? 0) * 3);
    c.fromArray(mesh.position, (mesh.index[i + 2] ?? 0) * 3);
    if (ray.intersectTriangle(a, b, c, false, hit) === null) continue;
    const distance = ray.origin.distanceTo(hit), slot = mesh.kind[v * 4];
    if (slot === SLOT.shoe) leather = Math.min(leather, distance);
    if (slot === SLOT.skin) skin = Math.min(skin, distance);
  }
  return [leather, skin];
}

it('keeps the ankle bones inside the boot at all three distances', () => {
  const name = 'shoes.boot.woman.skin.0.3', { body } = figureOf('woman');
  const meshes = makeParts([name], () => 0).get(name)?.meshes;
  if (meshes?.length !== 3) throw new Error('Missing boot meshes');
  const ray = new Ray();
  for (const [level, mesh] of meshes.entries()) for (const side of [0, 1]) {
    const foot = body.joints.p[B.foot + side * RIGHT_LEG];
    if (!foot) throw new Error('Missing ankle');
    // Look at both sides of the ankle, between the collar and the sole.
    for (const sign of [-1, 1]) for (const down of [0.009, 0.019, 0.024]) for (const z of [-0.008, 0, 0.008]) {
      ray.origin.set(foot[0] + sign * 0.08, foot[1] - down, foot[2] + z);
      ray.direction.set(-sign, 0, 0);
      const [shoe, skin] = depths(mesh, ray);
      const where = `mesh ${String(level)}, foot ${String(side)}, from ${String(sign)}, down ${String(down)}, ahead ${String(z)}`;
      expect(skin, where).toBeLessThan(0.08);
      expect(shoe, where).toBeLessThan(skin);
    }
  }
});
