/** Two installation views, a catalogue view and the Met plate. Also check the weight-bearing
 * contacts, the dark space under the lifted heel and the head socket. Camera
 * estimates and section conventions are in docs/research/draped-woman.md. */
import { BufferAttribute, BufferGeometry, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import type { Built } from './out.js';
import { drapedWoman } from './draped-woman.js';

function surface(g: Built): void {
  const { position: p, normal: n, index: f } = g.mesh;
  const count = p.length / 3;
  const keys: number[] = [];
  const seen = new Map<string, number>();
  const edges = new Set<number>();
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3();
  let min = Infinity, error = 0;
  for (let i = 0; i < count; i++) {
    const key = a.fromArray(p, 3 * i).toArray().join(',');
    if (!seen.has(key)) seen.set(key, seen.size);
    keys.push(seen.get(key) ?? -1);
    error = Math.max(error, Math.abs(1 - a.fromArray(n, 3 * i).length()));
  }
  const groups = Object.values(g.partRanges).flat();
  const volume = new Float64Array(groups.length);
  const ids = new Int32Array(count);
  groups.forEach(([first, last], i) => ids.fill(i, first, last));
  for (let j = 0; j < f.length; j += 3) {
    const i = f[j] ?? -1, k = f[j + 1] ?? -1, l = f[j + 2] ?? -1;
    a.fromArray(p, 3 * i);
    d.crossVectors(b.fromArray(p, 3 * k).sub(a), c.fromArray(p, 3 * l).sub(a));
    const piece = ids[i] ?? 0;
    volume[piece] = (volume[piece] ?? 0) + a.dot(d) / 6;
    a.fromArray(n, 3 * i).add(b.fromArray(n, 3 * k)).add(c.fromArray(n, 3 * l));
    min = Math.min(min, d.dot(a));
    for (let e = 0; e < 3; e++) {
      const u = keys[f[j + e] ?? -1] ?? -1;
      const v = keys[f[j + (e + 1) % 3] ?? -1] ?? -1;
      if (edges.has(u * count + v)) throw new Error('Directed edge repeated');
      if (!edges.delete(v * count + u)) edges.add(u * count + v);
    }
  }
  expect(min).toBeGreaterThan(0);
  expect(edges.size).toBe(0);
  expect(volume.every(x => x > 0)).toBe(true);
  expect(error).toBeLessThan(1e-6);
}

function contacts(g: Built): void {
  const { position, index } = g.mesh;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(new BufferAttribute(index.slice(), 1));
  try {
    const tree = new MeshBVH(geometry);
    const cast = (x: number, z: number, below: number, up: boolean): number => {
      const ray = new Ray(new Vector3(x, below, z), new Vector3(0, up ? 1 : -1, 0));
      const hit = tree.raycastFirst(ray);
      if (!hit) throw new Error('Missing ray hit');
      return hit.point.y;
    };
    expect(cast(.041, .011, 1.8, false)).toBeLessThan(1.595);
    expect(cast(-.083, -.022, 1.8, false)).toBeGreaterThan(1.678);
    expect(cast(-.201, -.036, .055, true)).toBeGreaterThan(.07);
    const mounts = g.partRanges.link ?? [];
    expect(mounts).toHaveLength(5);
    const bed = new BufferGeometry();
    const skirt = new BufferGeometry();
    try {
      const part = (name: string, geo: BufferGeometry): MeshBVH => {
        const span = g.partRanges[name]?.[0];
        if (!span) throw Error(name);
        geo.setAttribute('position', new BufferAttribute(position, 3));
        geo.setIndex(new BufferAttribute(index.filter(i => i >= span[0] && i < span[1]), 1));
        return new MeshBVH(geo);
      };
      const plinth = part('plinth', bed), chiton = part('chiton', skirt);
      for (const [a, b] of mounts) {
        let x = 0, z = 0, high = 0, low = Infinity;
        for (let i = a; i < b; i++) {
          x += (position[3 * i] ?? 0) / (b - a);
          z += (position[3 * i + 2] ?? 0) / (b - a);
          high = Math.max(high, position[3 * i + 1] ?? 0);
          low = Math.min(low, position[3 * i + 1] ?? 0);
        }
        const ray = new Ray(new Vector3(x, 0, z), new Vector3(0, 1, 0));
        expect(chiton.raycastFirst(ray)?.distance ?? Infinity).toBeLessThan(high);
        ray.origin.y = .2;
        ray.direction.y = -1;
        expect(plinth.raycastFirst(ray)?.point.y ?? 0).toBeGreaterThan(low);
      }
    } finally {
      bed.dispose();
      skirt.dispose();
    }
  } finally {
    geometry.dispose();
  }
}

// DP107614, Cornell 2015 front and side, Richter plate XCVI.
const views = [
  [-68.935, -2.30, -.186, 389.422, 1052.632, 956.02, 8.112],
  [-27.914, 1.666, -.53, 486.72, 596.86, 560.09, 2.410],
  [61.09, 3.282, -.566, 486.55, 562.44, 534.15, 2.496],
  [-8.234, -3.017, .624, 289.27, 572.65, 610.18, 5.31],
] as const;
const marks = [
  ['fracture', 329, 222, 425, 102, 0, 0, 223, 55],
  ['fracture', 360, 544, 340, 281, 0, 0, 113, 250],
  ['fracture', 351, 604, 349, 330, 0, 0, 133, 290],
  ['fracture', 313, 473, 310, 249, 0, 0, 0, 0],
  ['palm', 798, 643, 757, 332, 390, 286, 527, 293],
  ['bodice', 481, 404, 480, 191, 351, 216, 220, 151],
  ['bodice', 636, 423, 607, 211, 397, 166, 397, 161],
  ['bodice', 588, 556, 540, 286, 362, 253, 311, 237],
  ['bundle', 536, 846, 501, 472, 341, 432, 234, 410],
  ['himation', 426, 891, 0, 0, 0, 0, 0, 0],
  ['himation', 559, 1270, 418, 763, 321, 694, 181, 708],
  ['raised', 352, 1794, 379, 1048, 0, 0, 140, 1025],
  ['train', 141, 1816, 333, 1037, 0, 0, 0, 0],
  ['sleeve', 0, 0, 0, 0, 539, 110, 489, 116],
  ['middle', 739, 1301, 731, 754, 441, 765, 533, 754],
  ['long', 642, 1484, 662, 858, 471, 851, 466, 863],
  ['flat', 614, 1770, 594, 1041, 395, 991, 347, 1065],
  ['himation', 234, 1518, 373, 890, 0, 0, 0, 0],
] as const;

function projections(g: Built, near: boolean): void {
  const { position: p } = g.mesh;
  const end = p.length / 3;
  for (const [view, [az, el, roll, cx, cy, scale, distance]] of views.entries()) {
    const rad = Math.PI / 180, a = az * rad, b = el * rad, r = roll * rad;
    const xy = new Float32Array(end * 2);
    for (let i = 0; i < end; i++) {
      const x = p[i * 3] ?? 0, y = (p[i * 3 + 1] ?? 0) - .865, z = p[i * 3 + 2] ?? 0;
      const u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
      const v = w * Math.sin(b) - y * Math.cos(b);
      const k = scale / (1 - (w * Math.cos(b) + y * Math.sin(b)) / distance);
      xy[2 * i] = cx + k * (u * Math.cos(r) - v * Math.sin(r));
      xy[2 * i + 1] = cy + k * (v * Math.cos(r) + u * Math.sin(r));
    }
    for (const [name, ...pt] of marks) {
      const x = pt[2 * view] ?? 0, y = pt[2 * view + 1] ?? 0;
      if (x === 0) continue;
      const span = g.partRanges[name]?.[0];
      if (!span) throw Error(name);
      let closest = Infinity;
      for (let i = span[0]; i < span[1]; i++) {
        closest = Math.min(closest, ((xy[2 * i] ?? 0) - x) ** 2 + ((xy[2 * i + 1] ?? 0) - y) ** 2);
      }
      expect(Math.sqrt(closest) / scale, [view, x, y].join(',')).toBeLessThan(near ? .019 : .039);
    }
  }
}

describe.each([false, true])('03.12.17, near %s', near => {
  it('keeps the closed stone, projected landmarks, plinth and open socket', () => {
    const g = drapedWoman(near);
    expect(g.total).toBeLessThanOrEqual(near ? 215_000 : 9_000);
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.parts.plinth?.min[1]).toBe(0);
    expect(g.parts.plinth?.max[1]).toBeCloseTo(.05, 2);
    expect(g.parts.bodice?.max[1]).toBeCloseTo(1.73, 2);
    surface(g);
    contacts(g);
    projections(g, near);
  });
});
