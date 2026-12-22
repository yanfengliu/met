/** The front projection of 99.7.1, in pixels at 352 × 624, and contacts in
 * the two actual carvings. See docs/research/court-sculpture.md. */
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { invertedFraction, openAlong } from '../../lib/check.js';
import type { Built } from './out.js';
import { ruth } from './ruth.js';

const marks = [
  ['head', 166, 30], ['head', 113, 81], ['head', 187, 90], ['head', 151, 128], ['head', 164, 66], ['head', 178, 101],
  ['shoulders', 107, 173], ['shoulders', 45, 414], ['shoulders', 78, 414], ['shoulders', 285, 279], ['shoulders', 170, 334],
  ['locks', 205, 138], ['locks', 214, 223], ['mantle', 114, 275], ['mantle', 141, 315],
  ['sheaf', 151, 325], ['sheaf', 289, 328], ['sheaf', 252, 284], ['sheaf', 121, 429],
  ['raised knee', 133, 357], ['raised knee', 170, 452], ['low knee', 114, 532], ['foot', 216, 538], ['foot', 249, 534],
  ['raised knee', 199, 387], ['hem', 292, 502], ['base', 50, 552], ['base', 298, 550], ['base', 171, 598],
] as const;

function points(b: Built, name: string, read: (p: Vector3) => void): void {
  const v = new Vector3();
  for (const [from, to] of b.partRanges[name] ?? []) {
    for (let i = from; i < to; i++) read(v.fromArray(b.mesh.position, 3 * i));
  }
}

function part({ mesh, partRanges }: Built, name?: string): BufferGeometry {
  const ranges = name ? partRanges[name] : undefined;
  const g = new BufferGeometry();
  const indices = ranges ? mesh.index.filter(i => ranges.some(([a, b]) => i >= a && i < b)) : mesh.index;
  g.setAttribute('position', new BufferAttribute(mesh.position, 3));
  g.setAttribute('normal', new BufferAttribute(mesh.normal, 3));
  g.setIndex(new BufferAttribute(indices, 1));

  return g;
}

/** A wrist and some fingers have their lowest point inside a fold, which is
 * appropriate in a single marble. A fingertip buried to the knuckle is not. */
function handDepth(b: Built): number {
  const knee = new MeshBVH(part(b, 'raised knee'));
  let depth = -1;
  const ray = new Ray(new Vector3(), new Vector3(0, 1, 0));
  points(b, 'shoulders', p => {
    if (p.y > .64 || p.z < .04 || p.x > .15) return;
    ray.origin.copy(p);
    const hits = knee.raycast(ray, DoubleSide);
    if (hits.length % 2) depth = Math.max(depth, Math.min(...hits.map(h => h.distance)));
  });
  return depth;
}

for (const near of [false, true]) describe(near ? 'Ruth close up' : 'Ruth across the court', () => {
  const b = ruth(near);
  it('holds the pose in the front plate, including the hanging fingers and outer toe', () => {
    for (const [name, u, v] of marks) {
      let miss = Infinity;
      points(b, name, ({ x, y, z }) => {
        miss = Math.min(miss, Math.hypot(174 + 446 * x - 32 * z - u, 555 - 451 * y + 149 * z - v));
      });
      expect(miss, name + ' at ' + String(u) + ', ' + String(v)).toBeLessThan(near ? 10 : 14);
    }
  });

  it('keeps closed surfaces, even along the profile of the gathered hem', () => {
    expect(b.total).toBeLessThan(near ? 187_000 : 20_000);
    const g = part(b);
    expect(invertedFraction(g)).toBe(0);
    expect(openAlong(g, new Vector3(0, 1, 0))).toBeNull();
    expect(b.parts.hip?.min[2]).toBeGreaterThan(-.17);
  });

  it('rests on the knee and toes, with the grain through the hand and the palm on the raised knee', () => {
    const touches = (a: string, list: string[]): void => {
      const tree = new MeshBVH(part(b, a));
      for (const name of list) {
        const g = part(b, name);
        // Both sides need a tree. Comparing an unindexed surface to every
        // leaf of the other makes the close figure quadratic.
        g.boundsTree = new MeshBVH(g);
        expect(tree.intersectsGeometry(g, new Matrix4()), a + ' with ' + name).toBe(true);
      }
    };
    touches('stubble', ['base', 'low knee', 'foot', 'hem', 'gleanings']);
    touches('shoulders', ['head', 'mantle', 'sheaf']);
    touches('raised knee', ['hip', 'hem', 'foot']);
    const depth = handDepth(b);
    expect(depth).toBeGreaterThan(0);
    expect(depth).toBeLessThan(.004);
    const stone = new MeshBVH(part(b, 'stubble'));
    const down = new Ray(new Vector3(), new Vector3(0, -1, 0));
    let tip = Infinity;
    points(b, 'foot', p => {
      if (p.z < .216) return;
      down.origin.set(p.x, .14, p.z);
      const floor = stone.raycastFirst(down, DoubleSide);
      if (floor) tip = Math.min(tip, p.y - floor.point.y);
    });
    expect(tip).toBeLessThan(0);
    expect(tip).toBeGreaterThan(-.008);
  });
});
