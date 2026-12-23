/**
 * The numbers under the mesh pen (./armor-mesh.ts): frames as plain numbers, and runs of vertices moved from one array to another in one loop, which costs a
 * tenth of drawing them again.
 */
import { Box3, Matrix4, Sphere, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { ringOf } from '../lib/profile.js';
import type { Ring } from '../lib/profile.js';

/** A frame's axes and origin. */
export interface Frame {
  readonly xx: number; readonly xy: number; readonly xz: number;
  readonly yx: number; readonly yy: number; readonly yz: number;
  readonly zx: number; readonly zy: number; readonly zz: number;
  readonly x: number; readonly y: number; readonly z: number;
}

export function frameOf({ elements: e }: Matrix4): Frame {
  return { xx: e[0], xy: e[1], xz: e[2], yx: e[4], yy: e[5], yz: e[6], zx: e[8], zy: e[9], zz: e[10], x: e[12], y: e[13], z: e[14] };
}
export const HERE = frameOf(new Matrix4());

/** The frame `m` within the frame `f`. */
export function within(f: Frame, m: Matrix4): Frame {
  const q = frameOf(m);
  const x = (a: number, b: number, c: number): number => f.xx * a + f.yx * b + f.zx * c;
  const y = (a: number, b: number, c: number): number => f.xy * a + f.yy * b + f.zy * c;
  const z = (a: number, b: number, c: number): number => f.xz * a + f.yz * b + f.zz * c;
  return {
    xx: x(q.xx, q.xy, q.xz), xy: y(q.xx, q.xy, q.xz), xz: z(q.xx, q.xy, q.xz), yx: x(q.yx, q.yy, q.yz), yy: y(q.yx, q.yy, q.yz), yz: z(q.yx, q.yy, q.yz),
    zx: x(q.zx, q.zy, q.zz), zy: y(q.zx, q.zy, q.zz), zz: z(q.zx, q.zy, q.zz), x: x(q.x, q.y, q.z) + f.x, y: y(q.x, q.y, q.z) + f.y, z: z(q.x, q.y, q.z) + f.z,
  };
}

/** The frame that shows what stands in `f` as a mirror does that stands across one of its axes at `at`, for vertices whose places are the mesh's own. */
export function mirrorOf(f: Frame, axis: 'x' | 'y' | 'z', at: number): Frame {
  const [ax, ay, az] = axis === 'x' ? [f.xx, f.xy, f.xz] : axis === 'y' ? [f.yx, f.yy, f.yz] : [f.zx, f.zy, f.zz];
  const l = ax * ax + ay * ay + az * az || 1;
  const d = (ax * f.x + ay * f.y + az * f.z) / l + at;
  const k = -2 / l;
  return {
    xx: 1 + k * ax * ax, xy: k * ax * ay, xz: k * ax * az, yx: k * ay * ax, yy: 1 + k * ay * ay, yz: k * ay * az, zx: k * az * ax, zy: k * az * ay, zz: 1 + k * az * az,
    x: 2 * d * ax, y: 2 * d * ay, z: 2 * d * az,
  };
}

/** Moves `count` vertices, their places in `p` and ways in `n` from the vertex `from` on, by the frame `f` into `toP` and `toN` from the vertex `to` on. */
export function moved(p: ArrayLike<number>, n: ArrayLike<number>, from: number, count: number, f: Frame, toP: Float32Array, toN: Float32Array, to: number): void {
  const { xx, xy, xz, yx, yy, yz, zx, zy, zz } = f;
  const fx = f.x, fy = f.y, fz = f.z;
  const end = 3 * (from + count);
  for (let a = 3 * from, b = 3 * to; a < end; a += 3, b += 3) {
    const x = p[a] ?? 0, y = p[a + 1] ?? 0, z = p[a + 2] ?? 0;
    toP[b] = xx * x + yx * y + zx * z + fx;
    toP[b + 1] = xy * x + yy * y + zy * z + fy;
    toP[b + 2] = xz * x + yz * y + zz * z + fz;
    const u = n[a] ?? 0, v = n[a + 1] ?? 0, w = n[a + 2] ?? 0;
    const nx = xx * u + yx * v + zx * w, ny = xy * u + yy * v + zy * w, nz = xz * u + yz * v + zz * w;
    const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    toN[b] = nx * l;
    toN[b + 1] = ny * l;
    toN[b + 2] = nz * l;
  }
}

/** The points `g` of a patch, `nu` + 1 by `nv` + 1 of them, set by the frame `f` into `p` from the vertex `base` on, and the ways its smooth surface faces into `n`. */
export function draped(g: Float64Array, nu: number, nv: number, flip: boolean, f: Frame, p: Float32Array, n: Float32Array, base: number): void {
  const { xx, xy, xz, yx, yy, yz, zx, zy, zz } = f;
  const fx = f.x, fy = f.y, fz = f.z;
  const s = flip ? -1 : 1, row = 3 * (nu + 1);
  for (let j = 0, k = 0, a = 3 * base; j <= nv; j += 1) {
    const up = j < nv ? row : 0, down = j > 0 ? row : 0;
    for (let i = 0; i <= nu; i += 1, k += 3, a += 3) {
      const r = i < nu ? k + 3 : k, l = i > 0 ? k - 3 : k, u = k + up, d = k - down;
      const x = g[k] ?? 0, y = g[k + 1] ?? 0, z = g[k + 2] ?? 0;
      p[a] = xx * x + yx * y + zx * z + fx;
      p[a + 1] = xy * x + yy * y + zy * z + fy;
      p[a + 2] = xz * x + yz * y + zz * z + fz;
      const ax = (g[r] ?? 0) - (g[l] ?? 0), ay = (g[r + 1] ?? 0) - (g[l + 1] ?? 0), az = (g[r + 2] ?? 0) - (g[l + 2] ?? 0);
      const bx = (g[u] ?? 0) - (g[d] ?? 0), by = (g[u + 1] ?? 0) - (g[d + 1] ?? 0), bz = (g[u + 2] ?? 0) - (g[d + 2] ?? 0);
      const nx = s * (ay * bz - az * by), ny = s * (az * bx - ax * bz), nz = s * (ax * by - ay * bx);
      const wx = xx * nx + yx * ny + zx * nz, wy = xy * nx + yy * ny + zy * nz, wz = xz * nx + yz * ny + zz * nz;
      const q = Math.sqrt(wx * wx + wy * wy + wz * wz);
      const even = q > 1e-12 ? 1 / q : 0;
      n[a] = wx * even;
      n[a + 1] = even === 0 ? 1 : wy * even;
      n[a + 2] = wz * even;
    }
  }
}
/** The faces of such a patch, into the index `ix` from `at` on; gives the place after them. */
export function woven(nu: number, nv: number, flip: boolean, base: number, ix: Uint32Array, at: number): number {
  const w = nu + 1;
  let to = at;
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0, a = base + j * w; i < nu; i += 1, a += 1, to += 6) {
      ix[to] = ix[to + 3] = a;
      ix[to + 1] = flip ? a + w : a + 1;
      ix[to + 2] = ix[to + 4] = a + w + 1;
      ix[to + 5] = flip ? a + 1 : a + w;
    }
  }
  return to;
}

/** A run of one code up to this long is written vertex by vertex. */
const SHORT = 16;
/** Each of `count` vertices' `wide` numbers, `table`'s for its code, into `out`: what is left of a longer run is copied on. */
export function spread<T extends Float32Array | Uint8Array>(codes: Uint16Array, count: number, table: readonly number[], wide: number, out: T): T {
  for (let k = 0; k < count;) {
    const code = codes[k] ?? 0, from = wide * k;
    let end = k + 1;
    while (end < count && codes[end] === code) end += 1;
    const all = wide * (end - k);
    for (let b = 0; b < wide; b += 1) {
      const own = table[wide * code + b] ?? 0;
      for (let a = from + b, last = from + Math.min(all, wide * SHORT); a < last; a += wide) out[a] = own;
    }
    for (let done = wide * SHORT; done < all; done *= 2) out.copyWithin(from + done, from, from + Math.min(done, all - done));
    k = end;
  }
  return out;
}

/** Takes out of an index's corners `from` to `to` the triangles that face within 45° of `away`, and returns where the others now end. */
export function without(p: Float32Array, ix: Uint32Array, from: number, to: number, away: readonly [number, number, number]): number {
  let end = from;
  for (let k = from; k < to; k += 3) {
    const a = 3 * (ix[k] ?? 0), b = 3 * (ix[k + 1] ?? 0), c = 3 * (ix[k + 2] ?? 0);
    const x = p[a] ?? 0, y = p[a + 1] ?? 0, z = p[a + 2] ?? 0;
    const ux = (p[b] ?? 0) - x, uy = (p[b + 1] ?? 0) - y, uz = (p[b + 2] ?? 0) - z;
    const vx = (p[c] ?? 0) - x, vy = (p[c + 1] ?? 0) - y, vz = (p[c + 2] ?? 0) - z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const toward = nx * away[0] + ny * away[1] + nz * away[2];
    if (toward > 0 && 2 * toward * toward > nx * nx + ny * ny + nz * nz) continue;
    ix.copyWithin(end, k, k + 3);
    end += 3;
  }
  return end;
}

/** The first of an index's triangles whose first corner is `vertex` or a later one, where parts follow each other in both the vertices and the index. */
export function triangleOf(index: ArrayLike<number>, vertex: number): number {
  let lo = 0, hi = index.length / 3;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((index[3 * mid] ?? 0) < vertex) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Gives a mesh of `count` vertices at `p` the bounds three.js would, in two passes over the numbers. */
export function bounded(geometry: BufferGeometry, p: Float32Array, count: number): BufferGeometry {
  const end = 3 * count;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < end; k += 3) {
    const x = p[k] ?? 0, y = p[k + 1] ?? 0, z = p[k + 2] ?? 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  let far = 0;
  for (let k = 0; k < end; k += 3) {
    const x = (p[k] ?? 0) - cx, y = (p[k + 1] ?? 0) - cy, z = (p[k + 2] ?? 0) - cz;
    const d = x * x + y * y + z * z;
    if (d > far) far = d;
  }
  geometry.boundingBox = new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
  geometry.boundingSphere = new Sphere(new Vector3(cx, cy, cz), Math.sqrt(far));
  return geometry;
}

/** `from` moved into the larger `to`. */
export function grown<T extends Float32Array | Uint16Array | Uint32Array>(from: T, to: T): T {
  to.set(from);
  return to;
}

/** A pen's arrays: places, the ways the surface faces, places in the ornament, tones and the index. */
export type Store = [p: Float32Array, n: Float32Array, t: Float32Array, c: Uint16Array, ix: Uint32Array];
export const empty = (vertices: number, corners: number): Store => [
  new Float32Array(3 * vertices), new Float32Array(3 * vertices), new Float32Array(2 * vertices), new Uint16Array(vertices), new Uint32Array(corners),
];

const rings = new WeakMap<readonly (readonly [number, number])[], Map<number, Ring>>();
/** The ring of a turned piece's section, reckoned once for each list of points. */
export function turnedRing(points: readonly (readonly [number, number])[], crease: number): Ring {
  let own = rings.get(points);
  if (own === undefined) rings.set(points, own = new Map<number, Ring>());
  let ring = own.get(crease);
  if (ring === undefined) own.set(crease, ring = ringOf({ points, closed: false }, crease));
  return ring;
}
