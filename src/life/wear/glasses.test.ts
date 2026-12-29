/** Both lenses once had a slit over the pupil. The bridge floated above the nose. */
import { Ray, Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { facePoint } from '../body/face.js';
import { FACES } from '../cast/faces.js';
import { GLASSES, glassesPart } from './hats.js';

it('covers the middle of both sunglasses lenses at all three distances', () => {
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1)), hit = new Vector3();
  for (const { face } of Object.values(FACES)) {
    const meshes = glassesPart('dark', face, [0, 0, 0], 1);
    expect(meshes).toHaveLength(3);
    for (const mesh of meshes) {
      const panes: Triangle[] = [];
      const point = (j: number): Vector3 => new Vector3().fromArray(mesh.position, 3 * (mesh.index[j] ?? 0)).multiplyScalar(1000);
      for (let j = 0; j < mesh.index.length; j += 3)
        if (mesh.kind[4 * (mesh.index[j] ?? 0) + 3] === 3) panes.push(new Triangle(point(j), point(j + 1), point(j + 2)));
      // A slanted slit under a millimetre wide would show through at a conversational distance.
      let missed = 0;
      for (const side of [-1, 1]) for (const x of [31.5, 34.4, 36.7, 39.1]) for (let i = -8; i <= 8; i++) {
        ray.origin.set(side * x, -2 + i / 4, 120);
        if (!panes.some(({ a, b, c }) => ray.intersectTriangle(a, b, c, true, hit) !== null)) missed++;
      }
      expect(missed).toBe(0);
    }
  }
});

it('rests each bridge within half a millimetre of the nose', () => {
  const nose = new Float64Array(3), p = new Vector3();
  for (const { face } of Object.values(FACES)) {
    facePoint(24, 0, face, nose);
    const contact = new Vector3().fromArray(nose);
    for (const name of GLASSES) for (const mesh of glassesPart(name, face, [0, 0, 0], 1)) {
      let gap = Infinity;
      for (const i of mesh.index) gap = Math.min(gap, p.fromArray(mesh.position, 3 * i).multiplyScalar(1000).distanceTo(contact));
      expect(gap).toBeLessThan(0.5);
    }
  }
});
