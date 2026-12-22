/** Measurements against the actual marble, 26.120. See docs/research/milmore.md.
 * Near and far must agree on the gesture even when their detail differs. */
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedMesh, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';

import { GeometryBvhs } from '../../../walk/bvh-cache.js';
import { CollisionWorld } from '../../../walk/collision.js';
import { windingAlong } from '../../closure-readings.js';
import { attributeProblems, boxOf, boxProblems, invertedFraction, openAlong } from '../../lib/check.js';
import { inwardAlong, partVolumes } from '../../lib/facing.js';
import { artworkPieces, entryOf } from '../place.js';
import { engelhardSpace } from '../spaces-a.js';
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

/** Index both sides of a contact. A linear scan of a shirt per leg
 * triangle would make the high resolution checks quadratic. */
function touches(tree: MeshBVH, b: Built, name: string): boolean {
  const other = part(b, name);
  other.boundsTree = new MeshBVH(other);
  return tree.intersectsGeometry(other, new Matrix4());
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
    expect(b.total).toBeLessThanOrEqual(near ? 203_000 : 26_788);
    expect(attributeProblems(g)).toEqual([]);
    expect(boxProblems(boxOf(g), { min: [-1.2765, 0, -.413], max: [1.2765, 2.375, .413] }, .00001)).toEqual([]);
    expect(minimumArea(b.mesh)).toBeGreaterThan(1e-12);
    expect(invertedFraction(g)).toBe(0);
    const up = new Vector3(0, 1, 0);
    expect(openAlong(g, up)).toBeNull();
    expect(partVolumes(g, up).filter(v => v.volume <= v.noise)).toEqual([]);
    // Probe the shirt on its own. A fold that crosses through its lining
    // can otherwise hide inside the adjacent hip or arm.
    const shirt = part(b, 'back');
    for (const cells of [64, 208]) expect(inwardAlong(shirt, up, cells).lines).toBe(0);
  });

  it('plants the toe and heel on the 95 mm rail and supports the other knee on the ledge', () => {
    const b = milmore(near);
    const legs = new MeshBVH(part(b, 'legs'));
    const ground = new Vector3(0, 1, 0);
    for (const [x, z, support] of [[1.085, .24, .095], [1.013, .095, .095], [.6, -.044, .643]] as const) {
      const probe = new Ray(new Vector3(x, 0, z), ground);
      const depth = legs.raycastFirst(probe, DoubleSide)?.point.y ?? Infinity;
      expect(depth).toBeLessThanOrEqual(support);
      expect(depth).toBeGreaterThan(support - .014);
    }
    expect(touches(legs, b, 'back')).toBe(true);
    const dress = new MeshBVH(part(b, 'bodice'));
    for (const name of ['skirt', 'mantle', 'angelFace', 'poppies']) {
      expect(touches(dress, b, name), name).toBe(true);
    }
  });

  it('brings the chisel to the sphinx and both hands, keeping the pose from DT96', () => {
    const b = milmore(near);
    const tool = new MeshBVH(part(b, 'chisel'));
    for (const name of ['carvingArm', 'angelHand', 'sphinx']) {
      expect(touches(tool, b, name), name).toBe(true);
    }
    for (const [name, x, y] of [
      ['wings', 392, 47], ['wings', 209, 930], ['wings', 737, 856],
      ['hood', 507, 88], ['mantle', 644, 511], ['poppies', 510, 586],
      ['angelFace', 555, 185], ['sculptorFace', 1021, 225], ['back', 988, 330],
      ['back', 895, 570], ['back', 1058, 546], ['legs', 925, 811],
      ['chisel', 865, 98], ['legs', 1018, 844], ['legs', 1100, 935],
    ] as const) {
      expect(distanceFrom(b, name, x, y), name + ' near row ' + String(y)).toBeLessThan(10);
    }
  });
});

it('keeps the outer shirt tail wound out where the walk crosses the installed relief', () => {
  const at = engelhardSpace.placements.find(p => p.id === 10909);
  if (!at) throw new Error('Missing Milmore placement');
  const [work] = artworkPieces(entryOf(at.id), at);
  if (!work?.detail) throw new Error('Missing relief');
  const mesh = new InstancedMesh(work.geometry, undefined, 1);
  mesh.setMatrixAt(0, work.matrix);
  const world = new CollisionWorld(new GeometryBvhs());
  world.build([mesh]);
  const matrix = new Matrix4();
  mesh.getMatrixAt(0, matrix);
  // Four lines from closure.test.ts, in the distant form's unit box so
  // they follow the work. The deepest inverted run was 2.46 mm.
  for (const [x, z] of [[.407464, .005172], [.407292, .028957], [.41187, .023579], [.413362, .033671]] as const) {
    const p = new Vector3(x, 0, z).applyMatrix4(matrix);
    const [line] = world.crossings(p.x, p.z, -Infinity, Infinity);
    if (!line) throw new Error('Missed shirt');
    const hits = line.heights.map((y, i): [number, number] => [y, line.facings[i] ?? 0]).reverse();
    expect(windingAlong(hits)).toMatchObject({ sum: 0, inward: 0 });
  }
  mesh.dispose();
});
