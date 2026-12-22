/** The dark remnant and the three layers at the hip should still be in view
 * after the change in detail. Test by casting against the whole carving to
 * catch a hidden dowel, a filled flute or an overlong hem. */
import { BufferAttribute, BufferGeometry, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { eirene } from './eirene.js';
import type { Built } from './out.js';

function study(g: Built): void {
  const geometry = new BufferGeometry();
  const { position, index } = g.mesh;
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(new BufferAttribute(index.slice(), 1));
  const tree = new MeshBVH(geometry);
  const view = new Ray(new Vector3(), new Vector3(0, 0, -1));
  const front = (x: number, y: number, name: string): number => {
    view.origin.set((x - 231.5) * .00355, (579.5 - y) * .00355, 1);
    const hit = tree.raycastFirst(view);
    if (!hit?.face) throw new Error('Missing ' + name);
    const v = hit.face.a;
    expect(g.partRanges[name]?.some(([a, b]) => a <= v && v < b), name).toBe(true);
    return hit.point.z;
  };
  try {
    // The socket and the broken edges in the elevation of DT11659.
    const pin = front(151, 113, 'dowel');
    expect(front(159, 113, 'socket')).toBeGreaterThan(pin + .012);
    expect(front(149, 113, 'socket')).toBeLessThan(pin - .009);
    // The edge of the overfold stays behind the recess and the return below it.
    front(156, 120, 'socket');
    front(154, 189, 'socket');
    front(154, 215, 'socket');
    front(188, 84, 'overfold');
    front(283, 142, 'broken sleeve');
    front(199, 251, 'gathers');
    front(208, 255, 'gathers');
    front(262, 238, 'gathers');
    front(158, 310, 'inner steps');
    front(315, 286, 'hook');
    front(165, 552, 'advanced sandal');
    front(273, 541, 'peplos');
    // Three worn toes remain legible in the lower opening on both meshes.
    const toe = (x: number): number => front(x, 553, 'covered sandal');
    expect(toe(266) - toe(269)).toBeGreaterThan(.005);
    expect(toe(272) - toe(269)).toBeGreaterThan(.005);
    expect(toe(272) - toe(274)).toBeGreaterThan(.005);
    expect(toe(276) - toe(274)).toBeGreaterThan(.003);
    front(231, 574, 'plinth');
    // Two folds running across the breast, the flexed knee and the deep
    // straight channel beside the broken central pleat, in metres.
    const fold = (y: number): number => front(230, y, 'overfold');
    expect(fold(138) - fold(141)).toBeGreaterThan(.011);
    expect(fold(156) - fold(159)).toBeGreaterThan(.011);
    expect(front(195, 398, 'peplos') - front(195, 420, 'peplos')).toBeGreaterThan(.014);
    expect(front(239, 452, 'peplos') - front(254, 452, 'peplos')).toBeGreaterThan(.069);
  } finally {
    geometry.dispose();
  }
}

function joins(g: Built): void {
  const cache = new Map<string, MeshBVH>();
  const tree = (name: string): MeshBVH => {
    const found = cache.get(name);
    if (found) return found;
    const range = g.partRanges[name]?.[0];
    if (!range) throw new Error('No ' + name);
    const [start, end] = range;
    const { position, index } = g.mesh;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position.subarray(3 * start, 3 * end), 3));
    geometry.setIndex(Array.from(index.filter(i => i >= start && i < end), i => i - start));
    const next = new MeshBVH(geometry);
    cache.set(name, next);
    return next;
  };
  const segment = new Line3(), same = new Matrix4();
  const meet = (a: string, b: string, test: (p: Vector3) => boolean): void => {
    const touches = tree(a).bvhcast(tree(b), same, {
      intersectsTriangles: (p, q) => p.intersectsTriangle(q, segment) && test(segment.start),
    });
    expect(touches, a + ' and ' + b).toBe(true);
  };
  try {
    meet('advanced sandal', 'plinth', p => p.x < -.17 && p.z > .07);
    meet('covered sandal', 'plinth', p => p.x > .09 && p.z > .08);
    meet('covered sandal', 'peplos', p => p.z > .08 && p.y < .14);
    meet('advanced sandal', 'peplos', p => p.y > .12);
    meet('dowel', 'socket', p => p.z > .03);
    meet('socket', 'overfold', p => p.y > 1.74);
    meet('socket', 'stepped train', p => p.y > 1.56);
    meet('inner steps', 'stepped train', p => p.y < 1.04);
    meet('broken sleeve', 'short train', p => p.y > 1.4);
    meet('hook', 'short train', p => p.y < 1.14);
    meet('gathers', 'overfold', p => p.z > .18);
    meet('gathers', 'peplos', p => p.z > .14);
    meet('overfold', 'peplos', p => p.z < -.09);
  } finally {
    for (const b of cache.values()) b.geometry.dispose();
  }
}

function normals(g: Built): void {
  const { position, normal, index } = g.mesh;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), face = new Vector3();
  let minimum = Infinity, error = 0;
  for (let i = 0; i < position.length; i += 3) error = Math.max(error, Math.abs(a.fromArray(normal, i).length() - 1));
  for (let i = 0; i < index.length; i += 3) {
    const x = 3 * (index[i] ?? -1), y = 3 * (index[i + 1] ?? -1), z = 3 * (index[i + 2] ?? -1);
    a.fromArray(position, x);
    face.crossVectors(b.fromArray(position, y).sub(a), c.fromArray(position, z).sub(a));
    a.fromArray(normal, x).add(b.fromArray(normal, y)).add(c.fromArray(normal, z));
    minimum = Math.min(minimum, a.dot(face));
  }
  expect(minimum).toBeGreaterThan(0);
  expect(error).toBeLessThan(1e-6);
}

describe.each([false, true])('06.311, near %s', near => {
  it('retains the stepped drapery, exposed attachment and two different sandals', () => {
    const g = eirene(near);
    expect(g.total).toBeLessThanOrEqual(near ? 198_000 : 16_000);
    expect(g.parts.plinth?.min[1]).toBe(0);
    expect(g.parts.plinth?.max[1]).toBeCloseTo(.054, 2);
    expect(g.parts.overfold?.max[1]).toBeCloseTo(1.822, 2);
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    normals(g);
    study(g);
    joins(g);
  });
});
