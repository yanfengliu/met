/** The bronzes are closed solids. Verify the actual Float32 positions,
 * including split normal vertices, and fire each jet from the fitted body. */
import { BufferAttribute, BufferGeometry, DoubleSide, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { duck } from './duck.js';
import { duckMount, DUCK_SPOUTS } from './duck-mount.js';
import { frog, FROG_SPOUTS } from './frog.js';
import type { Built } from './out.js';
import type { V3 } from './vec.js';

function checkCasting(g: Built, budget: number): void {
  const { position: p, normal: n, index: idx } = g.mesh;
  expect(g.total).toBeLessThanOrEqual(budget);
  expect(idx.length).toBe(g.total * 3);
  const vertices: number[] = [];
  const weld = new Map<string, number>();
  let error = 0, leastY = Infinity;
  const normal = new Vector3();
  for (let j = 0; j < p.length; j += 3) {
    const key = String(p[j]) + ',' + String(p[j + 1]) + ',' + String(p[j + 2]);
    const id = weld.get(key) ?? weld.size;
    weld.set(key, id);
    vertices.push(id);
    error = Math.max(error, Math.abs(normal.fromArray(n, j).length() - 1));
    leastY = Math.min(leastY, p[j + 1] ?? Infinity);
  }
  expect(leastY).toBe(0);
  expect(error).toBeLessThan(.000001);
  const edges = new Map<number, number>();
  const edge = (i: number, j: number): void => {
    const a = vertices[i] ?? -1, b = vertices[j] ?? -1;
    const key = Math.min(a, b) * weld.size + Math.max(a, b);
    const old = edges.get(key) ?? 0, sign = a < b ? 1 : -1;
    if (a === b || old && old !== -sign) throw new Error('Coincident points or repeated edge');
    edges.set(key, old ? 2 : sign);
  };
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let leastArea = Infinity, worst = Infinity;
  for (let j = 0; j < idx.length; j += 3) {
    const i = idx[j] ?? 0, k = idx[j + 1] ?? 0, l = idx[j + 2] ?? 0;
    edge(i, k);
    edge(k, l);
    edge(l, i);
    a.fromArray(p, 3 * i);
    b.fromArray(p, 3 * k).sub(a);
    c.fromArray(p, 3 * l).sub(a);
    normal.crossVectors(b, c);
    leastArea = Math.min(leastArea, normal.length());
    a.fromArray(n, 3 * i).add(b.fromArray(n, 3 * k)).add(c.fromArray(n, 3 * l));
    worst = Math.min(worst, normal.dot(a));
  }
  expect(leastArea).toBeGreaterThan(1e-12);
  expect(worst).toBeGreaterThan(0);
  expect(edges.size).toBe(g.total * 1.5);
  // Two feet, each with a shank, a membrane and three toes. A shared
  // cap centre can pass the edge test while pinching two solids into one
  // vertex. Each closed shell contributes two to V − E + F, with E = 3F/2.
  const webbed = g.partRanges.webbed?.[0];
  if (webbed) {
    const unique = new Set(vertices.slice(webbed[0], webbed[1]));
    expect(unique.size - (g.partTriangles.webbed ?? 0) / 2).toBe(20);
  }
  expect(g.colour.every(c => Number.isFinite(c) && c >= 0 && c <= 1)).toBe(true);
  expect(g.finish.every(c => Number.isFinite(c) && c >= 0 && c <= 1)).toBe(true);
}

function mounted(g: Built, size?: V3): BufferGeometry {
  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(g.mesh.position.slice(), 3));
  geom.setIndex(new BufferAttribute(g.mesh.index.slice(), 1));
  if (!size) return geom;
  geom.computeBoundingBox();
  const box = geom.boundingBox;
  if (!box) throw new Error('Missing sculpture');
  const s = new Vector3(...size).divide(box.getSize(new Vector3()));
  const centre = box.getCenter(new Vector3());
  geom.translate(-centre.x, -box.min.y, -centre.z);
  geom.scale(s.x, s.y, s.z);
  return geom;
}

/** Send a ray back along the initial path of the water. It must hit a point
 * in the open throat with no part of a jaw or bill in the way. */
function outlets(g: Built, geom: BufferGeometry, points: readonly V3[], bearings: readonly number[]): void {
  expect(g.partRanges.outlet).toHaveLength(points.length);
  expect(points).toHaveLength(bearings.length);
  const tree = new MeshBVH(geom);
  points.forEach((p, i) => {
    const anchor = new Vector3(...p), a = (bearings[i] ?? 0) * Math.PI / 180;
    const d = new Vector3(Math.sin(a), 2, Math.cos(a)).normalize();
    const ray = new Ray(anchor.clone().addScaledVector(d, .055), d.negate());
    const hit = tree.raycastFirst(ray, DoubleSide);
    const range = g.partRanges.outlet?.[i];
    if (!hit?.face || !range) throw new Error('Expected a fountain outlet');
    expect(hit.face.a).toBeGreaterThanOrEqual(range[0]);
    expect(hit.face.a).toBeLessThan(range[1]);
    expect(hit.point.distanceTo(anchor)).toBeLessThan(.002);
  });
  geom.dispose();
}

function part(g: Built, name: string): MeshBVH {
  const geom = new BufferGeometry(), list = g.partRanges[name];
  if (!list) throw new Error('No ' + name + ' on the casting');
  geom.setAttribute('position', new BufferAttribute(g.mesh.position, 3));
  const indices: number[] = [], idx = g.mesh.index;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] ?? 0;
    if (list.some(([lo, hi]) => a >= lo && a < hi)) indices.push(a, idx[i + 1] ?? 0, idx[i + 2] ?? 0);
  }
  geom.setIndex(indices);
  return new MeshBVH(geom);
}

function grip(g: Built): void {
  const boy = part(g, 'boy'), breast = part(g, 'duck'), turtle = part(g, 'turtle');
  const seg = new Line3(), same = new Matrix4();
  let high = false, low = false;
  const both = boy.bvhcast(breast, same, {
    intersectsTriangles(a, b) {
      if (a.intersectsTriangle(b, seg)) {
        const { x, y, z } = seg.start;
        high ||= x > .049 && x < .105 && y > .5 && z > .11;
        low ||= x > .011 && x < .053 && y < .447 && z > .12;
      }
      return high && low;
    },
  });
  expect(both).toBe(true);
  const resting = boy.bvhcast(turtle, same, {
    intersectsTriangles: (a, b) => a.intersectsTriangle(b, seg) && seg.start.y > .038,
  });
  expect(resting).toBe(true);
  for (const piece of [boy, breast, turtle]) piece.geometry.dispose();
}

describe.each([false, true])('pool figures, near %s', near => {
  it('holds Scudder’s weight on the disc, clear of the three frog mouths', () => {
    const g = frog(near);
    checkCasting(g, near ? 96500 : 12000);
    const { dancer, disc, portrait } = g.parts;
    if (!dancer || !disc || !portrait) throw new Error('Missing part of Frog Fountain');
    expect(dancer.min[1]).toBeLessThan(disc.max[1]);
    expect(dancer.min[1]).toBeGreaterThan(disc.max[1] - .006);
    expect(portrait.max[1]).toBeGreaterThan(.94);
    expect(dancer.min[0]).toBeLessThan(-.31);
    expect(dancer.max[0]).toBeGreaterThan(.31);
    outlets(g, mounted(g, [.66, .953, .483]), FROG_SPOUTS, [0, 120, -120]);
  });

  it('holds the breast and lands both turtle and heel on the separate marble plate', () => {
    const g = duck(near), base = duckMount(near);
    checkCasting(g, near ? 100000 : 12000);
    checkCasting(base, near ? 58000 : 12000);
    expect(g.total + base.total).toBeLessThanOrEqual(near ? 153000 : 24000);
    expect(base.partRanges.duckling).toHaveLength(3);
    expect(base.partRanges.lily).toHaveLength(3);
    expect(base.parts.marble?.max[1]).toBeCloseTo(.41275, 7);
    expect(g.parts.boy?.min[1]).toBe(0);
    expect(g.parts.turtle?.min[1]).toBe(0);
    grip(g);
    const upper = mounted(g, [.597, .756, .349]);
    upper.translate(.039, .41275, .019);
    const p = upper.getAttribute('position');
    let foot = 0, rim = 0;
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i) - .41275;
      const r = Math.hypot(p.getX(i), p.getZ(i));
      if (h < .00001) foot = Math.max(foot, r);
      if (h < .004) rim = Math.max(rim, r);
    }
    expect(foot).toBeLessThan(.141);
    expect(rim).toBeLessThan(.148);
    outlets(base, mounted(base), DUCK_SPOUTS.slice(0, 3), [60, -60, 180]);
    outlets(g, upper, DUCK_SPOUTS.slice(3), [61]);
  });
});
