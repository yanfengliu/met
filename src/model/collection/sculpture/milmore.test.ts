/** Measurements against the actual marble, 26.120. See docs/research/milmore.md.
 * Near and far must agree on the gesture even when their detail differs. */
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { milmore } from './milmore.js';
import type { Built } from './out.js';

function part({ mesh, partRanges }: Built, name?: string): BufferGeometry {
  const g = new BufferGeometry();
  const ranges = name === undefined ? undefined : partRanges[name];
  if (name !== undefined && !ranges) throw new Error('Missing part ' + name);
  g.setAttribute('position', new BufferAttribute(mesh.position, 3));
  g.setAttribute('normal', new BufferAttribute(mesh.normal, 3));
  g.setIndex(new BufferAttribute(ranges ? mesh.index.filter(k => ranges.some(([a, b]) => a <= k && k < b)) : mesh.index, 1));
  return g;
}

function minimumArea({ position, index }: Built['mesh']): number {
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let min = Infinity;
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(position, (index[i] ?? 0) * 3);
    b.fromArray(position, (index[i + 1] ?? 0) * 3);
    c.fromArray(position, (index[i + 2] ?? 0) * 3);
    min = Math.min(min, b.sub(a).cross(c.sub(a)).lengthSq());
  }
  return Math.sqrt(min) / 2;
}

/** Project to the 1270 × 1016 study with the measured change in scale at the base.
 * A misplaced part can pass a bounding box check and still miss the silhouette. */
function distanceFrom(b: Built, partName: string, x: number, y: number): number {
  const p = b.mesh.position;
  let nearest = Infinity;
  for (const [from, to] of b.partRanges[partName] ?? []) {
    for (let j = from; j < to; j++) {
      const t = (p[3 * j + 2] ?? 0) / .826 + .5, k = (1014 + 77 * t) / 2.553;
      const u = 624 + 25.5 * t + (p[3 * j] ?? 0) * k;
      const v = 958 + 23 * t - (p[3 * j + 1] ?? 0) * k;
      nearest = Math.min(nearest, Math.hypot(x - u, y - v));
    }
  }
  return nearest;
}

for (const near of [false, true]) describe(near ? 'Milmore close view' : 'Milmore standing form', () => {
  it('preserves the size and outward faces of every solid, including small folds and tools', () => {
    const b = milmore(near);
    const g = part(b);
    expect(b.total).toBeLessThanOrEqual(near ? 148_000 : 20_000);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-1.2765, 0, -.413], max: [1.2765, 2.375, .413] }, .00001)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
  });

  it('brings the chisel to the sphinx and both hands, keeping the pose from DT96', () => {
    const b = milmore(near);
    const tool = new MeshBVH(part(b, 'chisel'));
    for (const name of ['carvingArm', 'angelHand', 'sphinx']) {
      expect(tool.intersectsGeometry(part(b, name), new Matrix4()), name).toBe(true);
    }
    for (const [name, x, y] of [
      ['wings', 392, 47], ['wings', 209, 930], ['wings', 737, 856],
      ['hood', 507, 88], ['mantle', 644, 511], ['poppies', 510, 586],
      ['angelFace', 555, 185], ['sculptorFace', 1021, 225],
      ['chisel', 865, 98], ['legs', 1018, 844], ['legs', 1100, 935],
    ] as const) {
      expect(distanceFrom(b, name, x, y), name + ' near row ' + String(y)).toBeLessThan(10);
    }
  });
});
