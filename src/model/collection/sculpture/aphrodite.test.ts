/** The Hamilton Aphrodite, Gallery 153. Contact with the floor, all four
 * supports under the low hand, the lifted heel and the drapery over the vase.
 * Image coordinates refer to the plates cited in docs/research/aphrodite.md. */
import { BufferAttribute, BufferGeometry, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import type { Built } from './out.js';
import { aphrodite } from './aphrodite.js';

function contacts(g: Built, near: boolean): void {
  const cache = new Map<string, MeshBVH>();
  const tree = (part: string): MeshBVH => {
    const found = cache.get(part);
    if (found) return found;
    const bounds = g.partRanges[part]?.[0];
    if (!bounds) throw new Error('Missing ' + part);
    const [first, end] = bounds;
    const { position, index } = g.mesh;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position.subarray(3 * first, 3 * end), 3));
    geometry.setIndex(Array.from(index.filter(i => i >= first && i < end), i => i - first));
    const bvh = new MeshBVH(geometry);
    cache.set(part, bvh);
    return bvh;
  };
  const line = new Line3(), same = new Matrix4();
  const meet = (a: string, b: string, at: (p: Vector3) => boolean): void => {
    const touches = tree(a).bvhcast(tree(b), same, {
      intersectsTriangles: (p, q) => p.intersectsTriangle(q, line) && at(line.start),
    });
    expect(touches, a + ' reaching ' + b).toBe(true);
  };
  try {
    meet('body', 'ground', p => p.x > -.078 && p.y < .02);
    meet('body', 'ground', p => p.x < -.12 && p.z > .063 && p.y < .02);
    meet('body', 'ground', p => p.x < -.08 && p.z < -.09 && p.y > .06);
    meet('body', 'portrait', p => p.y > 1.62);
    meet('body', 'cloth', p => p.y > .79);
    meet('vessel', 'ground', p => p.x > .13 && p.y < .02);
    meet('vessel', 'cloth', p => p.y > .62);
    meet('cloth', 'ground', p => p.z < -.14);
    meet('cloth', 'roll', p => p.y > .79);
    meet('panel', 'roll', p => p.y > .72);
    meet('fringe', 'panel', p => p.y > .37 && p.z > .06);
    for (const [x, split] of [[-.097, .143], [-.083, .143], [-.063, .135], [-.031, .12]] as const) {
      meet('body', 'struts', p => Math.abs(p.x - x) < .007 && p.z > split);
      meet('body', 'struts', p => Math.abs(p.x - x) < .007 && p.z < split);
    }
    if (near) {
      // The twisted ends disappear into the return of the mantle. Three
      // tassel roots previously emerged through that side at visitor level.
      for (const [y, z] of [[.394, .024], [.356, .091], [.322, .084]] as const) {
        const ray = new Ray(new Vector3(.503, y, z), new Vector3(-1, 0, 0));
        const cloth = tree('cloth').raycastFirst(ray);
        const root = tree('fringe').raycastFirst(ray);
        expect(cloth?.distance ?? Infinity).toBeLessThan(root?.distance ?? Infinity);
      }
    }
  } finally {
    for (const bvh of cache.values()) bvh.geometry.dispose();
  }
}

// The central body is one indexed two-manifold, even where a denser
// patch follows one detail and meets the coarser subdivision surface.
function surface(g: Built): void {
  const { position, normal, index } = g.mesh;
  const body = g.partRanges.body?.[0];
  if (!body) throw new Error('Missing body');
  const [first, end] = body;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), face = new Vector3();
  const pending = new Set<number>();
  let min = Infinity, error = 0;
  for (let j = 0; j < position.length; j += 3) {
    error = Math.max(error, Math.abs(a.fromArray(normal, j).length() - 1));
  }
  for (let j = 0; j < index.length; j += 3) {
    const u = index[j] ?? -1, v = index[j + 1] ?? -1, w = index[j + 2] ?? -1;
    a.fromArray(position, u * 3);
    face.crossVectors(b.fromArray(position, v * 3).sub(a), c.fromArray(position, w * 3).sub(a));
    a.fromArray(normal, u * 3).add(b.fromArray(normal, v * 3)).add(c.fromArray(normal, w * 3));
    min = Math.min(min, face.dot(a));
    if (u < first || u >= end) continue;
    for (let i = 0; i < 3; i++) {
      const k = index[j + i] ?? -1, l = index[j + (i + 1) % 3] ?? -1;
      if (l < first || l >= end || pending.has(k * end + l)) throw new Error('Bad body edge');
      if (!pending.delete(l * end + k)) pending.add(k * end + l);
    }
  }
  expect(pending.size).toBe(0);
  expect(error).toBeLessThan(1e-6);
  expect(min).toBeGreaterThan(0);
}

// Front (698 × 1047), oblique (717 × 1080). The latter is cropped at the knee.
// Points run from both knots to the repaired leg and the foot of the vessel.
// Protect projected coverage and the hand in front of the torso, independent
// of any one light, shader or local bundle of photographs.
const points = [
  ['portrait', 341, 61, 244, 50], ['portrait', 382, 62, 322, 43], ['portrait', 332, 148, 215, 159],
  ['portrait', 384, 155, 278, 211], ['portrait', 367, 184, 284, 261], ['body', 345, 202, 316, 293],
  ['body', 276, 211, 228, 310], ['body', 426, 217, 435, 316], ['body', 298, 278, 230, 419],
  ['body', 395, 282, 339, 429], ['body', 258, 351, 209, 534], ['body', 428, 354, 415, 563],
  ['body', 328, 333, 223, 512], ['body', 365, 281, 282, 423], ['body', 407, 300, 343, 450],
  ['body', 405, 308, 349, 463], ['body', 397, 326, 336, 489], ['body', 345, 382, 320, 578],
  ['body', 369, 459, 281, 709], ['body', 318, 446, 254, 701], ['body', 310, 503, 226, 800],
  ['body', 318, 511, 235, 809], ['body', 339, 517, 268, 817], ['body', 312, 645, 215, 1019],
  ['cloth', 431, 505, 434, 791], ['panel', 454, 535, 441, 878], ['roll', 479, 627, 522, 1000],
  ['vessel', 434, 733, 0, 0], ['vessel', 434, 858, 0, 0], ['body', 266, 864, 0, 0],
  ['body', 338, 874, 0, 0], ['body', 345, 805, 0, 0], ['body', 312, 787, 0, 0],
  ['body', 361, 740, 0, 0],
] as const;

function plate(g: Built, near: boolean, oblique: boolean): void {
  const [x0, y0, yaw, pitch, roll, scale, distance] = oblique
    ? [350.375, 748.351, 34.729, 7.095, -1.4185, 719.854, 6.442] as const
    : [353.087, 476.149, -.0422, 5.886, .4319, 429.955, 13.397] as const;
  const rad = Math.PI / 180, a = yaw * rad, b = pitch * rad, f = roll * rad;
  const p = new Vector3();
  const xy = new Float32Array(g.mesh.position.length / 3 * 2);
  for (let i = 0; i < xy.length / 2; i++) {
    const { x, y, z } = p.fromArray(g.mesh.position, i * 3);
    const u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
    const v = w * Math.sin(b) - (y - .9) * Math.cos(b), d = w * Math.cos(b) + (y - .9) * Math.sin(b);
    const k = scale / (1 - d / distance);
    xy[2 * i] = x0 + k * (u * Math.cos(f) - v * Math.sin(f));
    xy[2 * i + 1] = y0 + k * (v * Math.cos(f) + u * Math.sin(f));
  }
  for (const [j, [part, frontX, frontY, turnX, turnY]] of points.entries()) {
    const x = oblique ? turnX : frontX, y = oblique ? turnY : frontY;
    if (!x) continue;
    const hand = (j >= 13 && j <= 16) || (j >= 19 && j <= 22);
    let closest = Infinity;
    for (const [first, end] of g.partRanges[part] ?? []) {
      for (let i = first; i < end; i++) {
        if (hand && (g.mesh.position[3 * i + 2] ?? 0) < .11) continue;
        closest = Math.min(closest, ((xy[2 * i] ?? 0) - x) ** 2 + ((xy[2 * i + 1] ?? 0) - y) ** 2);
      }
    }
    expect(Math.sqrt(closest), part + ' at ' + String(x) + ', ' + String(y)).toBeLessThan(near || !oblique ? 8.5 : 13);
  }
}

describe.each([false, true])('The Hamilton Aphrodite, near %s', near => {
  it('matches both plates and seats the closed pieces in the ground, figure and support', () => {
    const g = aphrodite(near);
    expect(g.total).toBeLessThanOrEqual(near ? 211_000 : 16_500);
    expect(g.parts.ground?.min[1]).toBe(0);
    expect(g.parts.portrait?.max[1]).toBeCloseTo(1.87, 2);
    expect(g.parts.ground?.max[2]).toBeCloseTo(.265, 2);
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    surface(g);
    contacts(g, near);
    plate(g, near, false);
    plate(g, near, true);
  });
});
