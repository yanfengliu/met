/** Two interpolated soles and two different kinds of support. Check where
 * the geometry actually touches the sloped platform, fork and thigh. */
import { BufferAttribute, BufferGeometry, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import type { Built } from './out.js';
import { warrior } from './warrior.js';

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
    meet('body', 'block', p => p.z > .315 && p.y < .16);
    meet('body', 'block', p => p.z < .1 && p.z > 0 && p.y < .21);
    meet('body', 'block', p => p.z < -.24 && p.y > .23);
    meet('body', 'block', p => p.x < -.2 && p.z < -.15 && p.y > .225);
    meet('tree', 'block', p => p.x > .24 && p.y < .27);
    meet('tree', 'body', p => p.x < -.06 && p.y > .935);
    meet('tree', 'sword', p => p.y > .775);
    meet('tree', 'sword', p => p.y < .32);
    meet('body', 'cloak', p => p.y > 1.86);
    meet('body', 'cloak', p => p.y < 1.13);
    meet('body', 'fragments', p => p.y < 1.24);
    meet('body', 'bridges', p => p.x < -.45 && p.y > 1.86);
    meet('body', 'bridges', p => p.y < 1.26);
    meet('body', 'grip', p => p.y > 2.14);
    meet('body', 'strap', p => p.y > 1.48);
    meet('body', 'face', p => p.y > 1.94);
    meet('helmet', 'face', p => p.y > 2.04);
    meet('temples', 'face', p => p.y > 2);
    if (near) {
      // Across the short diagonal wound below the raised arm, the bottom
      // is recessed between two lips. Sample in +Z depth, not by colour.
      const z = (y: number): number => {
        const ray = new Ray(new Vector3(-.468, y, 0), new Vector3(0, 0, -1));
        const cut = tree('body').raycastFirst(ray);
        if (!cut) throw new Error('Missing left edge of the chest');
        return cut.point.z;
      };
      expect(.5 * (z(1.770) + z(1.778)) - z(1.774)).toBeGreaterThan(.003);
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

// Coverage by the correct anatomical part at 36 manually read points on
// DP-39853-001, 428 × 624. Depth constraints are checked independently.
function plate(g: Built, near: boolean): void {
  const marks = [
    ['helmet', 180, 44], ['helmet', 199, 71], ['helmet', 198, 91], ['helmet', 167, 83],
    ['face', 197, 111], ['face', 195, 128], ['grip', 80, 49], ['grip', 86, 81],
    ['body', 70, 139], ['body', 106, 142], ['body', 138, 134], ['bridges', 124, 123],
    ['body', 134, 157], ['body', 153, 173], ['body', 191, 181], ['body', 166, 222],
    ['body', 193, 244], ['body', 153, 248], ['fragments', 188, 302], ['bridges', 139, 286],
    ['cloak', 215, 169], ['cloak', 202, 341], ['cloak', 237, 334], ['cloak', 217, 126],
    ['strap', 265, 236], ['body', 255, 190], ['body', 166, 339], ['body', 169, 397],
    ['body', 224, 400], ['body', 221, 500], ['body', 225, 553], ['body', 242, 482],
    ['body', 191, 502], ['sword', 271, 393], ['sword', 309, 502], ['tree', 290, 357],
  ] as const;
  const rad = Math.PI / 180, a = .05 * rad, b = 15.7283 * rad, r = -.7618 * rad;
  const p = new Vector3();
  for (const [part, px, py] of marks) {
    let nearest = Infinity;
    for (const [first, end] of g.partRanges[part] ?? []) {
      for (let j = first; j < end; j++) {
        const { x, y, z } = p.fromArray(g.mesh.position, 3 * j);
        const u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
        const v = w * Math.sin(b) - y * Math.cos(b), d = w * Math.cos(b) + y * Math.sin(b);
        const k = 218.6 / (1 - d / 5.21186);
        const dx = 248.551 + k * (u * Math.cos(r) - v * Math.sin(r)) - px;
        const dy = 566.3914 + k * (u * Math.sin(r) + v * Math.cos(r)) - py;
        nearest = Math.min(nearest, dx * dx + dy * dy);
      }
    }
    expect(Math.sqrt(nearest), `${part} at ${String(px)}, ${String(py)}`).toBeLessThan(near ? 3.5 : 6);
  }
}

describe.each([false, true])('The wounded warrior, near %s', near => {
  it('carries the broken figure and his equipment on the graded stone', () => {
    const g = warrior(near);
    expect(g.total).toBeLessThanOrEqual(near ? 194_000 : 16_700);
    expect(g.parts.block?.min[1]).toBe(0);
    expect(g.parts.helmet?.max[1]).toBeCloseTo(2.21, 2);
    expect(g.parts.body?.min[1]).toBeCloseTo(.14, 2);
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    surface(g);
    contacts(g, near);
    plate(g, near);
  });
});
