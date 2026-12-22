/** 17.230.21. Pose fit in the Met plates, winding and closure, connection
 * of both supports under the uneven thighs and the weathering of the stone.
 * The photographs and scale assumptions are in docs/research/torso.md. */
import { BufferAttribute, BufferGeometry, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import type { Built } from './out.js';
import { torso } from './torso.js';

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
  const volume = [0, 0, 0];
  const pins = g.partRanges.pin ?? [];
  const first = pins[0]?.[0] ?? -1, second = pins[1]?.[0] ?? -1;
  for (let j = 0; j < f.length; j += 3) {
    const i = f[j] ?? -1, k = f[j + 1] ?? -1, l = f[j + 2] ?? -1;
    a.fromArray(p, 3 * i);
    d.crossVectors(b.fromArray(p, 3 * k).sub(a), c.fromArray(p, 3 * l).sub(a));
    const piece = i < first ? 0 : i < second ? 1 : 2;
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

function mounts(g: Built, near: boolean): void {
  const { position, index } = g.mesh;
  const end = g.partRanges.fragment?.[0]?.[1] ?? 0;
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(position.subarray(0, end * 3), 3));
  geo.setIndex(Array.from(index.filter(i => i < end)));
  try {
    const stone = new MeshBVH(geo);
    if (near) {
      const rough = (x: number, y: number): number => {
        const ray = new Ray(new Vector3(x, y, .4), new Vector3(0, 0, -1));
        const face = stone.raycastFirst(ray)?.face;
        if (!face) throw new Error('No stone hit');
        return Math.max(...[face.a, face.b, face.c].map(i => g.finish[2 * i] ?? 0));
      };
      expect(rough(-.056, .411)).toBeGreaterThan(.59);
      expect(rough(.018, .388)).toBeGreaterThan(.59);
      expect(rough(.072, .701)).toBeLessThan(.52);
    }
    const pins = g.partRanges.pin ?? [];
    expect(pins).toHaveLength(2);
    for (const [i, [a, b]] of pins.entries()) {
      const [x, z, height] = i ? [.058, .013, .213] as const : [-.076, .003, .073] as const;
      let at = Infinity, top = 0, radius = 0;
      for (let j = a; j < b; j++) {
        const p = new Vector3().fromArray(position, 3 * j);
        at = Math.min(at, p.y);
        top = Math.max(top, p.y);
        radius = Math.max(radius, Math.hypot(p.x - x, p.z - z));
      }
      expect(at).toBe(0);
      expect(g.finish[2 * a + 1]).toBeGreaterThan(.78);
      expect(radius).toBeCloseTo(.0185, 2);
      for (let j = 0; j < 12; j++) {
        const t = j * Math.PI / 6;
        const origin = new Vector3(x + .018 * Math.sin(t), 0, z + .018 * Math.cos(t));
        const hit = stone.raycastFirst(new Ray(origin, new Vector3(0, 1, 0)));
        expect(hit?.distance ?? Infinity).toBeLessThan(top);
        expect(Math.abs((hit?.distance ?? 0) - height)).toBeLessThan(.018);
      }
    }
  } finally {
    geo.dispose();
  }
}

// DP-14287-141 at 40%, DP107602 at 38%, DP107603 at 36%. Locations
// include the tips of the neck break, the torn arm, navel and chips,
// the top of the long pin and the end of the weight-bearing leg.
const views = [
  [-1.519, .633, .182, 605.519, 841.794, 1543.441, 2.496],
  [48.262, -2.53, .5, 599.602, 723.900, 889.16, 4.99],
  [20.594, -4.693, -.206, 689.493, 768.585, 1230.974, 4.03],
] as const;
const marks = [
  [617, 137, 600, 317, 703, 210], [566, 201, 539, 370, 607, 272],
  [783, 471, 593, 507, 766, 462], [863, 574, 699, 562, 884, 545],
  [924, 520, 699, 527, 912, 508], [539, 467, 495, 510, 582, 469],
  [560, 732, 504, 664, 602, 662], [609, 868, 517, 732, 635, 777],
  [520, 907, 485, 757, 569, 808], [640, 944, 521, 778, 655, 835],
  [591, 1129, 520, 877, 628, 982], [756, 1119, 594, 872, 769, 970],
  [483, 1432, 517, 1054, 584, 1231], [694, 1208, 622, 933, 752, 1052],
] as const;

function projections(g: Built, near: boolean): void {
  const { position: p } = g.mesh;
  const end = g.partRanges.fragment?.[0]?.[1] ?? 0;
  for (const [view, [az, el, roll, cx, cy, scale, distance]] of views.entries()) {
    const rad = Math.PI / 180, a = az * rad, b = el * rad, r = roll * rad;
    const xy = new Float32Array(end * 2);
    for (let i = 0; i < end; i++) {
      const x = p[i * 3] ?? 0, y = (p[i * 3 + 1] ?? 0) - .45, z = p[i * 3 + 2] ?? 0;
      const u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
      const v = w * Math.sin(b) - y * Math.cos(b);
      const k = scale / (1 - (w * Math.cos(b) + y * Math.sin(b)) / distance);
      xy[2 * i] = cx + k * (u * Math.cos(r) - v * Math.sin(r));
      xy[2 * i + 1] = cy + k * (v * Math.cos(r) + u * Math.sin(r));
    }
    for (const pt of marks) {
      const x = pt[2 * view] ?? 0, y = pt[2 * view + 1] ?? 0;
      let closest = Infinity;
      for (let i = 0; i < end; i++) {
        closest = Math.min(closest, ((xy[2 * i] ?? 0) - x) ** 2 + ((xy[2 * i + 1] ?? 0) - y) ** 2);
      }
      expect(Math.sqrt(closest) / scale, [view, x, y].join(',')).toBeLessThan(near ? .009 : .022);
    }
  }
}

describe.each([false, true])('17.230.21, near %s', near => {
  it('keeps the projected pose, both pins and a closed marble fragment', () => {
    const g = torso(near), limits = g.parts.fragment;
    expect(g.total).toBeLessThanOrEqual(near ? 120_000 : 9_000);
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    expect((limits?.max[1] ?? 0) - (limits?.min[1] ?? 0)).toBeCloseTo(.838, 2);
    expect(limits?.max[1]).toBeCloseTo(.906, 2);
    surface(g);
    mounts(g, near);
    projections(g, near);
  });
});
