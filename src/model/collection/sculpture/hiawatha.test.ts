/** The lower body and its two hands rest on different surfaces. Check
 * actual intersections at those locations at both sampling densities. */
import { BufferAttribute, BufferGeometry, Line3, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { hiawatha } from './hiawatha.js';
import type { Built } from './out.js';

function contacts(g: Built): void {
  const trees = new Map<string, MeshBVH>();
  function tree(part: string): MeshBVH {
    const found = trees.get(part);
    if (found) return found;
    const bounds = g.partRanges[part]?.[0];
    if (!bounds) throw new Error('Missing ' + part);
    const geometry = new BufferGeometry();
    const { position, index } = g.mesh;
    const [first, end] = bounds;
    geometry.setAttribute('position', new BufferAttribute(position.subarray(3 * first, 3 * end), 3));
    geometry.setIndex(Array.from(index.filter(i => i >= first && i < end), i => i - first));
    const bvh = new MeshBVH(geometry);
    trees.set(part, bvh);
    return bvh;
  }
  const segment = new Line3(), same = new Matrix4();
  const meet = (a: string, b: string, at: (p: Vector3) => boolean): void => {
    const touches = tree(a).bvhcast(tree(b), same, {
      intersectsTriangles: (p, q) => p.intersectsTriangle(q, segment) && at(segment.start),
    });
    expect(touches, a + ' reaching ' + b).toBe(true);
  };
  try {
    meet('arms', 'face', p => p.y < 1.13 && p.x > .17 && p.z > -.114);
    meet('arms', 'stump', p => p.x > .4 && p.y > .93);
    meet('arms', 'lifted', p => p.y < .742 && p.z > .205);
    meet('pelt', 'seat', p => p.y < .638 && p.z < -.18);
    meet('planted', 'seat', p => p.y < .117 && p.z > .21 && p.z < .31);
    meet('planted', 'seat', p => p.y < .079 && p.z > .396);
    meet('binding', 'shortFeather', p => p.y > 1.33);
    meet('binding', 'longFeather', p => p.y > 1.34);
    meet('quiver', 'earth', p => p.y < .09);
    meet('quiver', 'shafts', p => p.y > .45);
    meet('shafts', 'bow', p => p.y < .58);
    meet('ivy', 'stump', p => p.y > .74);
    meet('plants', 'earth', p => p.y < .115);
  } finally {
    for (const t of trees.values()) t.geometry.dispose();
  }
}

function skin(g: Built): void {
  const { position, normal, index } = g.mesh;
  const ids = new Map<string, number>();
  const v = new Vector3();
  const count = position.length / 3, weld = new Uint32Array(count);
  let deviation = 0;
  for (let i = 0; i < count; i++) {
    const key = String(position[3 * i]) + ',' + String(position[3 * i + 1]) + ',' + String(position[3 * i + 2]);
    const id = ids.get(key) ?? ids.size;
    ids.set(key, id);
    weld[i] = id;
    deviation = Math.max(deviation, Math.abs(v.fromArray(normal, i * 3).length() - 1));
  }
  expect(deviation).toBeLessThan(1e-6);
  const pending = new Set<number>();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let lowest = Infinity;
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i] ?? -1, k = index[i + 1] ?? -1, l = index[i + 2] ?? -1;
    a.fromArray(position, j * 3);
    b.fromArray(position, k * 3).sub(a);
    c.fromArray(position, l * 3).sub(a);
    v.crossVectors(b, c);
    a.fromArray(normal, j * 3).add(b.fromArray(normal, k * 3)).add(c.fromArray(normal, l * 3));
    lowest = Math.min(lowest, v.dot(a));
    for (let u = 0; u < 3; u++) {
      const p = weld[index[i + u] ?? -1] ?? -1, q = weld[index[i + (u + 1) % 3] ?? -1] ?? -1;
      if (p < 0 || q < 0 || p === q || pending.has(p * count + q)) throw new Error('Invalid edge');
      if (!pending.delete(q * count + p)) pending.add(p * count + q);
    }
  }
  expect(lowest).toBeGreaterThan(0);
  expect(pending.size).toBe(0);
}

// Reproject the original carving through the camera estimated from the Met
// plate (1190 x 2000). These 27 points check coverage by the correct parts.
// The contact tests above catch errors in depth that a single view cannot.
function plate(g: Built): void {
  const points = [
    ['longFeather', 617, 56], ['shortFeather', 567, 115], ['binding', 601, 220],
    ['face', 719, 372], ['face', 733, 391], ['face', 775, 304], ['arms', 738, 429],
    ['arms', 806, 439], ['arms', 965, 539], ['arms', 619, 447], ['arms', 589, 592],
    ['arms', 586, 670], ['arms', 591, 733], ['arms', 651, 727], ['arms', 694, 600],
    ['pelt', 675, 668], ['lifted', 550, 759], ['planted', 439, 838], ['planted', 401, 984],
    ['planted', 409, 1201], ['planted', 294, 1265], ['stump', 840, 746],
    ['bow', 826, 528], ['quiver', 745, 851], ['quiver', 750, 1195],
    ['plants', 577, 1136], ['plants', 635, 1077],
  ] as const;
  const rad = Math.PI / 180, a = 10.8221 * rad, b = 5.937 * rad, r = 1.325 * rad;
  const p = new Vector3();
  for (const [part, px, py] of points) {
    let nearest = Infinity;
    for (const [first, end] of g.partRanges[part] ?? []) {
      for (let j = first; j < end; j++) {
        const { x, y, z } = p.fromArray(g.mesh.position, 3 * j);
        const u = x * Math.cos(a) - z * Math.sin(a), w = x * Math.sin(a) + z * Math.cos(a);
        const v = w * Math.sin(b) - y * Math.cos(b), d = w * Math.cos(b) + y * Math.sin(b);
        const k = 776 / (1 - d / 7.56);
        const dx = 546.73 + k * (u * Math.cos(r) - v * Math.sin(r)) - px;
        const dy = 1267.2 + k * (u * Math.sin(r) + v * Math.cos(r)) - py;
        nearest = Math.min(nearest, dx * dx + dy * dy);
      }
    }
    expect(Math.sqrt(nearest), `${part} at ${String(px)}, ${String(py)}`).toBeLessThan(21);
  }
}

describe.each([false, true])('Hiawatha, near %s', near => {
  it('keeps the inclined head, grip, elbow, feet and attributes supported on closed marble', () => {
    const g = hiawatha(near);
    expect(g.total).toBeLessThanOrEqual(near ? 170_000 : 17_000);
    expect(g.parts.earth?.min[1]).toBe(0);
    expect(g.parts.longFeather?.max[1]).toBeCloseTo(1.524, 3);
    expect(g.parts.lifted?.min[1]).toBeGreaterThan(.16);
    expect(g.parts.planted?.min[1]).toBeLessThan(.04);
    expect(g.colour.every(c => c >= 0 && c <= 1)).toBe(true);
    expect(g.finish.every(c => c >= 0 && c <= 1)).toBe(true);
    skin(g);
    contacts(g);
    plate(g);
  });
});
