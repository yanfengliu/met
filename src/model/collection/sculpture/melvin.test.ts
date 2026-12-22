/** French's Mourning Victory, The Met 15.75. DT11598 and the oblique views
 * in docs/research/melvin.md distinguish this version from the cemetery one. */
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { partVolumes } from '../../lib/facing.js';
import { melvin } from './melvin.js';
import type { Built } from './out.js';

function geometry(b: Built, name?: string): BufferGeometry {
  const { position, normal, index } = b.mesh;
  const ranges = name === undefined ? undefined : b.partRanges[name];
  if (name !== undefined && !ranges) throw new Error('Missing ' + name);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setIndex(new BufferAttribute(ranges ? index.filter(i => ranges.some(([a, z]) => a <= i && i < z)) : index, 1));
  return g;
}

function minimumArea({ position, index }: Built['mesh']): number {
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let least = Infinity;
  for (let j = 0; j < index.length; j += 3) {
    a.fromArray(position, (index[j] ?? 0) * 3);
    b.fromArray(position, (index[j + 1] ?? 0) * 3);
    c.fromArray(position, (index[j + 2] ?? 0) * 3);
    least = Math.min(least, b.sub(a).cross(c.sub(a)).lengthSq());
  }
  return .5 * Math.sqrt(least);
}

/** Distance from a landmark in the original, full-size photograph. */
function miss(b: Built, name: string, x: number, y: number): number {
  let d = Infinity;
  const { position, index } = b.mesh;
  const ranges = b.partRanges[name] ?? [];
  const dx = (k: number): number => 1275 + (position[3 * k] ?? 0) * 1617 / 1.454 - x;
  const dy = (k: number): number => 3500 - (position[3 * k + 1] ?? 0) * 3343 / 3.061 - y;
  // A landmark can lie in the middle of a long edge on the distant form.
  for (let j = 0; j < index.length; j += 3) {
    const first = index[j] ?? 0;
    if (!ranges.some(([a, z]) => a <= first && first < z)) continue;
    for (let e = 0; e < 3; e++) {
      const a = index[j + e] ?? 0, c = index[j + (e + 1) % 3] ?? 0;
      const u = dx(a), v = dy(a), du = dx(c) - u, dv = dy(c) - v;
      const t = Math.max(0, Math.min(1, -(u * du + v * dv) / Math.max(1e-16, du * du + dv * dv)));
      d = Math.min(d, (u + t * du) ** 2 + (v + t * dv) ** 2);
    }
  }
  return Math.sqrt(d);
}

for (const near of [false, true]) describe(near ? 'Mourning Victory up close' : 'Mourning Victory from the court', () => {
  it('keeps the marble at catalogue size, with closed outward-facing solids and a forward elbow', () => {
    const b = melvin(near), g = geometry(b);
    expect(b.total).toBeLessThanOrEqual(near ? 228_000 : 15_500);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-.727, 0, -.365], max: [.727, 3.061, .365] }, .00001)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
    expect(b.parts['figure']?.max[2]).toBeCloseTo(.365, 5);
    expect(b.parts['portrait']?.max[2]).toBeLessThan(.21);
    expect(b.parts['signature'] !== undefined).toBe(near);
  });

  it('keeps the lifted hand under the flag, the other on the branch and the cloth around the foot', () => {
    const b = melvin(near);
    const body = new MeshBVH(geometry(b, 'figure'));
    for (const name of ['laurel', 'rolledEdge', 'portrait', 'sash']) {
      const target = geometry(b, name);
      Object.assign(target, { boundsTree: new MeshBVH(target) });
      expect(body.intersectsGeometry(target, new Matrix4()), name).toBe(true);
    }
    for (const [name, x, y] of [
      ['laurel', 632, 256], ['laurel', 895, 377], ['laurel', 605, 807],
      ['figure', 1564, 503], ['figure', 617, 630], ['figure', 1794, 896],
      ['flag', 1514, 274], ['rolledEdge', 1559, 403], ['portrait', 1462, 875],
      ['sash', 1245, 1315], ['foot', 1455, 2924], ['feathers', 1981, 2562],
      ['train', 1468, 3236],
    ] as const) {
      expect(miss(b, name, x, y), name + ' at row ' + String(y)).toBeLessThan(16);
    }
  });
});
