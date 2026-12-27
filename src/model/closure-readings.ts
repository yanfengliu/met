/**
 * The readings src/model/closure.test.ts takes of each shape: its triangles in world metres, whether a face stands upright, the winding a vertical
 * line meets above a point, whether a face is one side of a two-sided membrane, and a line's crossings read by their winding.
 * Bound: helpers of that gate, which states their bounds and proves them red; `upright` is checked there on fixtures.
 */
import { Box3, DoubleSide, Ray, Triangle, Vector3 } from 'three';
import type { BufferGeometry, Matrix4 } from 'three';
import type { MeshBVH } from 'three-mesh-bvh';

/** A shape's triangles in world metres, as one of its pieces stands, nine numbers each. */
export function worldTriangles(geometry: BufferGeometry, world: Matrix4): Float64Array {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const count = index?.count ?? position.count;
  const out = new Float64Array(count * 3);
  const v = new Vector3();
  for (let k = 0; k < count; k += 1) {
    v.fromBufferAttribute(position, index === null ? k : index.getX(k)).applyMatrix4(world);
    out[k * 3] = v.x;
    out[k * 3 + 1] = v.y;
    out[k * 3 + 2] = v.z;
  }
  return out;
}

/** How far either side of an upright face its inside is looked for, and how narrow across vertical lines an upright face is, in its geometry's frame. */
export const BEHIND = 1e-4;

/**
 * Whether the face at `a`, `b`, `c` stands upright: lines along `vertical`, a unit direction in its frame, see it at most BEHIND wide, twice its area
 * in plan over its longest edge in plan (its height across that edge). A face that is a point or a segment in plan is upright.
 */
export function upright(a: Vector3, b: Vector3, c: Vector3, vertical: Vector3): boolean {
  const twice = Math.abs(new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).dot(vertical));
  const plan = (p: Vector3, q: Vector3): number => {
    const d = new Vector3().subVectors(q, p);
    return d.addScaledVector(vertical, -d.dot(vertical)).length();
  };
  return twice <= BEHIND * Math.max(plan(a, b), plan(b, c), plan(c, a));
}

/** Whether some face of `geometry` crosses lines along `vertical`, a unit direction in its frame: a face that does not stand upright. */
export function faceAcross(geometry: BufferGeometry, vertical: Vector3): boolean {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let k = 0; k + 2 < (index?.count ?? position.count); k += 3) {
    const corner = (j: number): number => (index === null ? j : index.getX(j));
    a.fromBufferAttribute(position, corner(k));
    b.fromBufferAttribute(position, corner(k + 1));
    c.fromBufferAttribute(position, corner(k + 2));
    if (!upright(a, b, c, vertical)) return true;
  }
  return false;
}

/**
 * Each upright face calls for fourteen parallel rays. When they run along Y, gather the BVH's triangles once by their XZ bounds. The intersections
 * use Three.js’s double-sided ray rule and its distance, normal and barycentric tests. A ray through an edge goes back to the full height grouping below.
 * Limit the index to a linear number of entries. Where many broad triangles overlap one another, fall back to the original BVH.
 */
function columnsOf(tree: MeshBVH) {
  const position = tree.geometry.getAttribute('position'), index = tree.geometry.getIndex();
  const count = (index?.count ?? position.count) / 3;
  const size = Math.max(1, Math.min(192, Math.ceil(Math.sqrt(count))));
  const { min, max } = tree.getBoundingBox(new Box3());
  const dx = size / Math.max(1e-12, max.x - min.x), dz = size / Math.max(1e-12, max.z - min.z);
  const cell = (x: number): number => Math.max(0, Math.min(size - 1, Math.floor(x)));
  const row = (x: number): number => cell((x - min.x) * dx), col = (z: number): number => cell((z - min.z) * dz);
  interface Face { x0: number; x1: number; z0: number; z1: number; a: Vector3; b: Vector3; c: Vector3; i: number; normal?: Vector3 }
  const cells: Face[][] = Array.from({ length: size * size }, () => []);
  // The triangles supplied by shapecast are mutable. Keep each vertex once, addressed by its buffer index.
  const vertices: Vector3[] = [];
  const corner = (i: number, v: Vector3): Vector3 => vertices[index === null ? i : index.getX(i)] ??= v.clone();
  let remaining = 128 * count;
  const gather = {
    intersectsBounds: () => true,
    intersectsTriangle({ a, b, c }: Triangle, i: number): boolean {
      const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
      const lo = row(x0), hi = row(x1), low = col(z0), high = col(z1);
      remaining -= (hi - lo + 1) * (high - low + 1);
      if (remaining < 0) return true;
      const face = { x0, x1, z0, z1, a: corner(3 * i, a), b: corner(3 * i + 1, b), c: corner(3 * i + 2, c), i };
      for (let r = lo; r <= hi; r += 1) for (let k = low; k <= high; k += 1) cells[r * size + k]?.push(face);
      return false;
    },
  };
  const overflow = tree.shapecast(gather);
  const ray = new Ray(), point = new Vector3(), at = new Vector3();
  const here = (q: Vector3): readonly Face[] => cells[row(q.x) * size + col(q.z)] ?? [];
  const sum = (q: Vector3, vertical: Vector3, reach: number): number | undefined => {
    if (overflow) return undefined;
    ray.origin.copy(q).addScaledVector(vertical, reach);
    ray.direction.copy(vertical).negate();
    const { x, y, z } = ray.origin;
    const scale = 1 / ray.direction.y;
    let winding = 0;
    for (const f of here(q)) {
      if (q.x < f.x0 || q.x > f.x1 || q.z < f.z0 || q.z > f.z1) continue;
      const a = f.a, b = f.b, c = f.c;
      if (vertical.y > 0) {
        // Ray.intersectTriangle in Three.js r186, specialised to strictly downward rays. The projection
        // is XZ, both shear terms are zero. Preserve the order of the edge products and scaled distance.
        const ax = a.x - x, az = a.z - z, bx = b.x - x, bz = b.z - z, cx = c.x - x, cz = c.z - z;
        const u = cx * bz - cz * bx, v = ax * cz - az * cx, w = bx * az - bz * ax;
        if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
        const d = u + v + w;
        if (d === 0) continue;
        const h = scale * (u * (a.y - y) + v * (b.y - y) + w * (c.y - y));
        if (d > 0 ? h < 0 : h > 0) continue;
        ray.at(h / d, point);
      } else if (!ray.intersectTriangle(a, b, c, false, point)) continue;
      if (ray.origin.distanceTo(point) >= reach) continue;
      Triangle.getBarycoord(point, a, b, c, at);
      if (Math.min(at.x, at.y, at.z) < 1e-9) return undefined;
      const normal = f.normal ??= Triangle.getNormal(a, b, c, new Vector3());
      winding += Math.sign(normal.dot(vertical));
    }
    return winding;
  };
  return { tree, position, index, sum, here };
}

// Each immutable shape is read in turn. Retain only the last index.
let columns: ReturnType<typeof columnsOf> | undefined;

/**
 * The winding at `q`, in a geometry's frame, of the faces that a line along `vertical`, a unit direction, meets above it, from `reach` above it: +1 for
 * each looking up and −1 for each looking down, so 1 inside a closed part wound outward and 0 outside. Hits at one height that lie on edges of their
 * triangles and face one way count once, one surface met through an edge, as the walk's crossing query reads them but for its second reading of a
 * line whose edges there are not one (src/walk/crossing-rule.ts).
 */
export function windingAbove(bvh: MeshBVH, q: Vector3, vertical: Vector3, reach: number): number {
  if (vertical.x === 0 && vertical.z === 0) {
    if (columns?.tree !== bvh) columns = columnsOf(bvh);
    const count = columns.sum(q, vertical, reach);
    if (count !== undefined) return count;
  }
  const ray = new Ray(q.clone().addScaledVector(vertical, reach), vertical.clone().negate());
  const hits = bvh
    .raycast(ray, DoubleSide)
    .filter((h) => h.distance < reach)
    .map((h) => {
      const at = h.barycoord ?? undefined;
      return { d: h.distance, facing: Math.sign(h.face?.normal.dot(vertical) ?? 0), edge: at === undefined || Math.min(at.x, at.y, at.z) < 1e-9 };
    })
    .sort((p, r) => p.d - r.d);
  let winding = 0;
  let level: typeof hits = [];
  for (const hit of hits) {
    if (level.length > 0 && hit.d - (level[0]?.d ?? 0) >= 1e-6) level = [];
    if (hit.edge && level.some((l) => l.edge && l.facing === hit.facing)) continue;
    level.push(hit);
    winding += hit.facing;
  }
  return winding;
}

/** Whether another face of `geometry` lies back to back on face `face` at its point `p`: the face is one side of a two-sided membrane. */
export function backed(geometry: BufferGeometry, face: number, p: Vector3, normal: Vector3): boolean {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const [a, b, c, n, r] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const behind = (k: number): boolean => {
    if (k === face * 3) return false;
    const corner = (j: number): number => (index === null ? j : index.getX(j));
    a.fromBufferAttribute(position, corner(k));
    b.fromBufferAttribute(position, corner(k + 1)).sub(a);
    c.fromBufferAttribute(position, corner(k + 2)).sub(a);
    n.crossVectors(b, c);
    const length = n.length();
    if (length < 1e-12 || n.dot(normal) / length > -0.999) return false;
    r.subVectors(p, a);
    if (Math.abs(r.dot(n)) / length > 1e-6) return false;
    // Barycentric coordinates of p in the other face.
    const [bb, bc, cc, rb, rc] = [b.dot(b), b.dot(c), c.dot(c), r.dot(b), r.dot(c)];
    const d = bb * cc - bc * bc;
    const u = (cc * rb - bc * rc) / d;
    const w = (bb * rc - bc * rb) / d;
    return u >= -1e-9 && w >= -1e-9 && u + w <= 1 + 1e-9;
  };
  // Try neighbours first. A candidate just beyond the cell edge can still be within tolerance, so keep the complete search on a miss.
  if (columns?.position === position && columns.index === index && columns.here(p).some((f) => behind(f.i * 3))) return true;
  for (let k = 0; k + 2 < (index?.count ?? position.count); k += 3) if (behind(k)) return true;
  return false;
}

/**
 * The faces the vertical line through (x, z) crosses among `tris`, as drawn. Return each height and facing (1 up, −1 down), highest first.
 * Every line through this shape uses the same horizontal edges and determinant. Keep these in double precision and divide only at the sample.
 */
export function projectFaces(tris: Float64Array): (x: number, z: number) => [number, number][] {
  // In source order, A in plan, the two edge vectors, signed double area and offset into tris.
  const plan = new Float64Array(tris.length);
  let length = 0;
  for (let o = 0; o < tris.length; o += 9) {
    const ax = tris[o] ?? 0, az = tris[o + 2] ?? 0, bx = (tris[o + 3] ?? 0) - ax, bz = (tris[o + 5] ?? 0) - az;
    const cx = (tris[o + 6] ?? 0) - ax, cz = (tris[o + 8] ?? 0) - az;
    const d = bz * cx - bx * cz;
    if (Math.abs(d) < 1e-14) continue;
    plan[length] = ax;
    plan[length + 1] = az;
    plan[length + 2] = bx;
    plan[length + 3] = bz;
    plan[length + 4] = cx;
    plan[length + 5] = cz;
    plan[length + 6] = d;
    plan[length + 7] = o;
    length += 8;
  }
  return (x, z) => {
    const hits: [number, number][] = [];
    for (let i = 0; i < length; i += 8) {
      const dx = x - (plan[i] ?? 0), dz = z - (plan[i + 1] ?? 0), d = plan[i + 6] ?? 0;
      const w = ((plan[i + 3] ?? 0) * dx - (plan[i + 2] ?? 0) * dz) / d;
      const u = (dx * (plan[i + 5] ?? 0) - dz * (plan[i + 4] ?? 0)) / -d;
      if (u < -1e-12 || w < -1e-12 || u + w > 1 + 1e-12) continue;
      const o = plan[i + 7] ?? 0, ay = tris[o + 1] ?? 0;
      hits.push([ay + u * ((tris[o + 4] ?? 0) - ay) + w * ((tris[o + 7] ?? 0) - ay), Math.sign(d)]);
    }
    return hits.sort((p, q) => q[0] - p[0]);
  };
}

/**
 * A line's crossings (`projectFaces`) read by their winding as drawn (faces looking up entering, those looking down leaving): the sum of their facings,
 * the length where their parity and their winding disagree on what is inside, where parts overlap, and the length where more faces look down than up
 * above it, wound inside out. Hits within 1 µm of height are read together.
 */
export function windingAlong(hits: readonly (readonly [number, number])[]): { sum: number; overlap: number; inward: number } {
  let winding = 0;
  let parity = 0;
  let overlap = 0;
  let inward = 0;
  for (let k = 0; k < hits.length; ) {
    const top = hits[k]?.[0] ?? 0;
    let n = 0;
    for (; k < hits.length && top - (hits[k]?.[0] ?? 0) < 1e-6; k += 1, n += 1) winding += hits[k]?.[1] ?? 0;
    parity = (parity + n) % 2;
    const next = hits[k]?.[0];
    if (next !== undefined && winding !== 0 !== (parity === 1)) overlap += top - next;
    if (next !== undefined && winding < 0) inward += top - next;
  }
  return { sum: winding, overlap, inward };
}

/**
 * The length of a vertical line where two readings of its crossings, each `[height, facing]` in any order, disagree on what is inside: inside where
 * more of a reading's crossings below look down than up, as src/walk/footing.ts `under` reads the walk's own (src/walk/collision.ts `crossings`).
 */
export function insideApart(a: readonly (readonly [number, number])[], b: readonly (readonly [number, number])[]): number {
  const inside = (reading: readonly (readonly [number, number])[], y: number): boolean => reading.reduce((w, [h, facing]) => (h < y ? w - facing : w), 0) > 0;
  const cuts = [...a, ...b].map(([h]) => h).sort((p, q) => p - q);
  let apart = 0;
  for (let i = 0; i + 1 < cuts.length; i += 1) {
    const [low, high] = [cuts[i] ?? 0, cuts[i + 1] ?? 0];
    if (high > low && inside(a, (low + high) / 2) !== inside(b, (low + high) / 2)) apart += high - low;
  }
  return apart;
}
