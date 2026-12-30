/** From the front the lobe tapered to a point under the frame of the glasses. From the side the inner folds read as one ring. */
import { Ray, Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { MeshBuilder } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { ear } from './ear.js';
import type { Face } from './face.js';

function pair(face: Face, step: number): Mesh {
  const out = new MeshBuilder();
  ear(out, [0, 0, 0], 1, face, 0, step);
  return out.done();
}

it('rounds the lobes under the temples in the close view', () => {
  for (const { face } of Object.values(FACES)) {
    const p = pair(face, 1).position;
    for (const side of [-1, 1]) {
      const points = Array.from({ length: p.length / 3 }, (_, i) => new Vector3().fromArray(p, 3 * i)).filter((v) => v.x * side > 0);
      const bottom = Math.min(...points.map((v) => v.y));
      // In the bottom half millimetre the soft lobe should still span at least 3.5 mm in a front view.
      const end = points.filter((v) => v.y < bottom + 0.5).map((v) => v.x);
      expect(Math.max(...end) - Math.min(...end)).toBeGreaterThan(3.5);
    }
  }
});

/** A ray from the side reads the shade of the visible triangle 11 mm above the ear canal. */
function open(mesh: Mesh, side: number, z: number): number {
  const ray = new Ray(new Vector3(110 * side, -8, z), new Vector3(-side, 0, 0));
  const p = (i: number): Vector3 => new Vector3().fromArray(mesh.position, 3 * (mesh.index[i] ?? -1));
  const light = (i: number): number => (mesh.kind[4 * (mesh.index[i] ?? -1) + 2] ?? NaN) / 255;
  const hit = new Vector3(), weights = new Vector3();
  let nearest = -Infinity, shade = NaN;
  for (let i = 0; i < mesh.index.length; i += 3) {
    const a = p(i), b = p(i + 1), c = p(i + 2);
    if (!ray.intersectTriangle(a, b, c, false, hit) || side * hit.x <= nearest) continue;
    nearest = side * hit.x;
    Triangle.getBarycoord(hit, a, b, c, weights);
    shade = weights.x * light(i) + weights.y * light(i + 1) + weights.z * light(i + 2);
  }
  return shade;
}

it('keeps a shaded hollow between the two branches of the antihelix in both portrait meshes', () => {
  for (const step of [1, 2]) {
    const mesh = pair(FACES.even.face, step);
    for (const side of [-1, 1]) {
      const hollow = open(mesh, side, -22);
      const folds = Math.min(open(mesh, side, -26), open(mesh, side, -17));
      expect(folds - hollow).toBeGreaterThan(0.12);
    }
  }
});

it('closes each bowl without collapsed triangles at any distance', () => {
  for (const step of [1, 2, 4]) for (const { face } of Object.values(FACES)) {
    const { position, index } = pair(face, step);
    const p = Array.from({ length: position.length / 3 }, (_, i) => new Vector3().fromArray(position, i * 3));
    let least = Infinity;
    for (let i = 0; i < index.length; i += 3) {
      const a = p[index[i] ?? -1], b = p[index[i + 1] ?? -1], c = p[index[i + 2] ?? -1];
      if (!a || !b || !c) throw Error('Missing ear vertex');
      least = Math.min(least, new Triangle(a, b, c).getArea());
    }
    expect(least).toBeLessThan(Infinity);
    expect(least).toBeGreaterThan(0);
  }
});

it('turns the rim under behind the ear in both portrait meshes', () => {
  const hit = new Vector3();
  for (const { face } of Object.values(FACES)) for (const step of [1, 2]) {
    const { position, index } = pair(face, step);
    const p = Array.from({ length: position.length / 3 }, (_, i) => new Vector3().fromArray(position, i * 3));
    // Through the rear edge, 14 mm behind the ear canal. The two surfaces
    // face in opposite directions and enclose several millimetres of tissue.
    for (const side of [-1, 1]) for (const y of [-12, -16, -20]) {
      const ray = new Ray(new Vector3(side * 110, y, -35), new Vector3(-side, 0, 0));
      let outer = -Infinity, inner = Infinity;
      for (let i = 0; i < index.length; i += 3) {
        const a = p[index[i] ?? -1], b = p[index[i + 1] ?? -1], c = p[index[i + 2] ?? -1];
        if (!a || !b || !c) throw Error('Missing ear vertex');
        if (side * a.x < 0) continue;
        if (ray.intersectTriangle(a, b, c, true, hit)) outer = Math.max(outer, side * hit.x);
        if (ray.intersectTriangle(c, b, a, true, hit)) inner = Math.min(inner, side * hit.x);
      }
      expect(outer - inner).toBeGreaterThan(2);
      expect(outer - inner).toBeLessThan(17);
    }
  }
});
