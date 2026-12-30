/** Unfold the guide in the page frame. The actual two-hand contact, including the print, is covered in body/grasp.test.ts. */
import { Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { MeshBuilder, SLOT } from '../draw/mesh.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { guide } from './guide.js';

function print(every: number) {
  const out = new MeshBuilder();
  guide(out, every, rigid(B.hand + RIGHT_ARM), (u, v, lift) => [-100 * u, 105 * v, lift]);
  return out.done();
}

it('prints the guide on both faces, clear of the fold and facing the reader from either side', () => {
  const m = print(1), faces = new Set<string>(), t = new Triangle(), normal = new Vector3();
  const point = (i: number): Vector3 => new Vector3().fromArray(m.position, 3 * (m.index[i] ?? -1));
  let margin = Infinity, area = Infinity, facing = Infinity;
  for (let i = 0; i < m.index.length; i += 3) {
    t.set(point(i), point(i + 1), point(i + 2));
    const sign = Math.sign(t.a.x), side = Math.sign(t.a.z);
    for (const p of [t.a, t.b, t.c]) {
      // Agree on the leaf and on the side. Keep the picture off the crease, the trim and the coloured head's surface.
      margin = Math.min(margin, sign * p.x, 100 - Math.abs(p.x), 105 - Math.abs(p.y), side > 0 ? p.z - 1.4 : -0.2 - p.z);
    }
    area = Math.min(area, t.getArea());
    facing = Math.min(facing, t.getNormal(normal).z * side);
    faces.add([sign, side, t.a.y > 58 ? 'head' : 'body'].join('/'));
  }
  expect(faces.size).toBe(8);
  expect(margin).toBeGreaterThan(0);
  expect(area).toBeGreaterThan(0);
  expect(facing).toBeCloseTo(1);
  expect(m.chart.every(v => v === 0)).toBe(true);
  expect(m.kind.every((v, i) => i % 4 !== 0 || v === SLOT.prop)).toBe(true);
});

it('keeps just the large patches of ink at the two distant levels', () => {
  for (const every of [2, 4]) {
    const m = print(every);
    expect(m.index.length).toBeGreaterThan(0);
    expect(m.index.length / 3).toBeLessThanOrEqual(16);
  }
});
