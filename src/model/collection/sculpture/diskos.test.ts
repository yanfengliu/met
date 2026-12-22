/** 07.286.87. Check the grip in section across the disk. The two studs
 * and the surviving toes should all meet the display surface. */
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { diskos } from './diskos.js';
import type { Built } from './out.js';

/** The two different methods of building the shoulders and head must
 * leave no seam. Count each directed edge on the actual float32 surface. */
function skin(g: Built): void {
  const { position, normal, index } = g.mesh;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), face = new Vector3();
  const n = position.length / 3;
  const welded = new Map<string, number>();
  const ids = new Uint32Array(n);
  let minimum = Infinity, error = 0;
  for (let i = 0; i < n; i++) {
    const key = a.fromArray(position, 3 * i).toArray().join(',');
    if (!welded.has(key)) welded.set(key, i);
    ids[i] = welded.get(key) ?? 0;
    error = Math.max(error, Math.abs(a.fromArray(normal, 3 * i).length() - 1));
  }
  const edges = new Set<number>();
  let repeats = 0;
  for (let i = 0; i < index.length; i += 3) {
    const x = 3 * (index[i] ?? -1), y = 3 * (index[i + 1] ?? -1), z = 3 * (index[i + 2] ?? -1);
    a.fromArray(position, x);
    face.crossVectors(b.fromArray(position, y).sub(a), c.fromArray(position, z).sub(a));
    a.fromArray(normal, x).add(b.fromArray(normal, y)).add(c.fromArray(normal, z));
    minimum = Math.min(minimum, a.dot(face));
    for (let j = 0; j < 3; j++) {
      const p = ids[index[i + j] ?? -1] ?? -1;
      const q = ids[index[i + (j + 1) % 3] ?? -1] ?? -1;
      if (edges.has(p * n + q)) repeats++;
      if (!edges.delete(q * n + p)) edges.add(p * n + q);
    }
  }
  expect(minimum).toBeGreaterThan(0);
  expect(error).toBeLessThan(1e-6);
  expect(repeats).toBe(0);
  expect(edges.size).toBe(0);
}

function support(g: Built): void {
  const geometry = new BufferGeometry();
  const { position, index } = g.mesh;
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(new BufferAttribute(index.slice(), 1));
  const tree = new MeshBVH(geometry);
  const disk = new Vector3(.01774, .23207, .01379);
  const axis = new Vector3(.842, .533, .077).normalize();
  const up = new Vector3(-.533, .842, 0).normalize(), across = up.clone().cross(axis);
  const order = (start: Vector3, direction: Vector3, max: number): string[] => {
    const hits = tree.raycast(new Ray(start, direction), DoubleSide, 0, max);
    return hits.sort((a, b) => a.distance - b.distance).map(hit => {
      const k = hit.face?.a ?? -1;
      return Object.entries(g.partRanges).find(([, ranges]) => ranges.some(([lo, hi]) => lo <= k && k < hi))?.[0] ?? '';
    });
  };
  try {
    const cut = (height: number, width: number): string[] => {
      const from = disk.clone().addScaledVector(up, height).addScaledVector(across, width).addScaledVector(axis, .06);
      return order(from, axis.clone().negate(), .069);
    };
    // There must be overlap, with the thumb on the opposite face.
    for (const x of [.0028, .0001, -.00266, -.00545]) {
      expect(cut(-.007, x)).toEqual(['athlete', 'disk', 'athlete', 'disk']);
    }
    expect(cut(-.012, .0028)).toEqual(['disk', 'athlete', 'disk', 'athlete']);
    expect(cut(.006, .002)).toEqual(['disk', 'disk']);
    const vertical = new Vector3(0, 1, 0);
    const heel = order(new Vector3(-.0203, -.002, .00033), vertical, .012);
    expect(heel.slice(0, 3)).toEqual(['heel', 'athlete', 'heel']);
    const ankle = order(new Vector3(.0126, -.002, -.00756), vertical, .022);
    expect(ankle.slice(0, 3)).toEqual(['peg', 'athlete', 'peg']);
    const [lo, hi] = g.partRanges.athlete?.[0] ?? [0, 0];
    let missing = Infinity, toes = Infinity;
    for (let i = lo; i < hi; i++) {
      const x = position[3 * i] ?? 0, y = position[3 * i + 1] ?? 0;
      if (x > .006) missing = Math.min(missing, y);
      if (x < -.035) toes = Math.min(toes, y);
    }
    expect(missing).toBeGreaterThan(.013);
    expect(missing).toBeLessThan(.016);
    expect(toes).toBe(0);
  } finally {
    geometry.dispose();
  }
}

describe.each([false, true])('07.286.87, near %s', near => {
  it('holds the rim with all five digits above the two pins and the supporting foot', () => {
    const g = diskos(near);
    expect(g.total).toBeLessThanOrEqual(near ? 66_000 : 5_400);
    expect(g.parts.peg?.min[1]).toBe(0);
    expect(g.parts.heel?.min[1]).toBe(0);
    expect(g.parts.disk?.max[1]).toBeCloseTo(.2451, 3);
    expect(g.parts.head?.max[1]).toBeCloseTo(.2325, 3);
    if (near) {
      expect(g.parts.accession?.max[1]).toBeLessThan(.0085);
      expect(g.parts.accession?.min[1]).toBeGreaterThan(.004);
    }
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    skin(g);
    support(g);
  });
});
