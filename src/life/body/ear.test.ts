/** A patch of unshaded skin came through the ear of a visitor in profile. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { MeshBuilder, SLOT, addGrid } from '../draw/mesh.js';
import { B } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { ear } from './ear.js';
import { facePoint } from './face.js';
import { FACE_COLS } from './head.js';

it('keeps the temple behind the bowl of each ear at every mesh level', () => {
  const hit = new Vector3(), hold = rigid(B.head);
  for (const [name, { face }] of Object.entries(FACES)) for (const step of [1, 2, 4]) {
    const out = new MeshBuilder();
    ear(out, [0, 0, 0], 1, face, 0, step);
    const firstSkin = out.count;
    // Same triangles as head(), limited to the sides of the skull in millimetres.
    for (const start of [12, FACE_COLS - 20]) {
      const p = new Float64Array(3);
      addGrid(out, {
        rows: 13, cols: 9, closed: false, flip: false, slot: SLOT.skin, sheet: 0,
        normal: () => [0, 1, 0], hold: () => hold, shade: () => 1,
        position: (i, j) => {
          facePoint(i + 24, (start + j) / FACE_COLS, face, p);
          return p;
        },
      }, step);
    }
    const { index, position } = out.done();
    const points = Array.from({ length: out.count }, (_, i) => new Vector3().fromArray(position, i * 3));
    const at = (i: number) => {
      const p = points[index[i] ?? -1];
      if (!p) throw Error('Missing profile vertex');
      return p;
    };
    for (const side of [-1, 1]) for (const y of [-22, -19, -16]) for (const z of [-22, -19, -17]) {
      const ray = new Ray(new Vector3(100 * side, y, z), new Vector3(-side, 0, 0));
      let dish = -Infinity, skull = -Infinity;
      for (let i = 0; i < index.length; i += 3) {
        if (!ray.intersectTriangle(at(i), at(i + 1), at(i + 2), false, hit)) continue;
        if ((index[i] ?? -1) < firstSkin) dish = Math.max(dish, side * hit.x);
        else skull = Math.max(skull, side * hit.x);
      }
      expect(skull).toBeGreaterThan(0);
      expect(dish - skull, `${name} step ${String(step)} at ${[side, y, z].join(',')}`).toBeGreaterThan(0.3);
    }
  }
});
