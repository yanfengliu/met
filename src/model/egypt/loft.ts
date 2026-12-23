/**
 * Carved forms made of skins: closed tubes of points, one ring after another, each laid by a function of its own. A dozen of them lapping into one another
 * make an Egyptian statue, whose parts meet in the same firm edges, for a hundredth of the time a solid carved on a grid takes.
 * Forms are laid out in metres, x across, y up from the foot, z toward the front, and come out in the unit box a work's record scales up
 * (src/model/collection/place.ts). uv.x is what a part is (./statuary.ts `PART`), uv.y how open to the light a point is: 1 on a bare face, less in a fold.
 */
import type { BufferGeometry } from 'three';

import type { MeshBuilder } from '../lib/index.js';

/** Writes point `i` of ring `j` to `to` at `k`. */
type Place = (i: number, j: number, to: Float64Array, k: number) => void;

/** A closed tube of `rings` rings of `around` points, flat at its two ends. Which way it is wound does not matter. */
export function skin(b: MeshBuilder, around: number, rings: number, place: Place, part: number): void {
  const count = around * rings;
  const p = new Float64Array(count * 3);
  for (let j = 0; j < rings; j += 1) for (let i = 0; i < around; i += 1) place(i, j, p, 3 * (i + j * around));
  const g = (k: number): number => p[k] ?? 0;
  const n = new Float64Array(count * 3);
  for (let j = 0; j + 1 < rings; j += 1) {
    for (let i = 0; i < around; i += 1) {
      const a = 3 * (i + j * around), q = 3 * (((i + 1) % around) + j * around), c = q + 3 * around, d = a + 3 * around;
      const ux = g(c) - g(a), uy = g(c + 1) - g(a + 1), uz = g(c + 2) - g(a + 2);
      const vx = g(d) - g(q), vy = g(d + 1) - g(q + 1), vz = g(d + 2) - g(q + 2);
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, q, c, d]) {
        n[k] = (n[k] ?? 0) + nx;
        n[k + 1] = (n[k + 1] ?? 0) + ny;
        n[k + 2] = (n[k + 2] ?? 0) + nz;
      }
    }
  }
  const middle = (j: number): [number, number, number] => {
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < around; i += 1) {
      x += g(3 * (i + j * around)) / around;
      y += g(3 * (i + j * around) + 1) / around;
      z += g(3 * (i + j * around) + 2) / around;
    }
    return [x, y, z];
  };
  // The tube's own sense: its faces look away from the line between its ends' middles where the sum of their volumes about one of them is positive.
  const first = middle(0), last = middle(rings - 1);
  let about = 0;
  for (let k = 0; k < count * 3; k += 3) about += (n[k] ?? 0) * (g(k) - (first[0] + last[0]) / 2) + (n[k + 1] ?? 0) * (g(k + 1) - (first[1] + last[1]) / 2) + (n[k + 2] ?? 0) * (g(k + 2) - (first[2] + last[2]) / 2);
  const out = about >= 0 ? 1 : -1;
  const base = b.vertexCount;
  for (let j = 0; j < rings; j += 1) {
    for (let i = 0; i < around; i += 1) {
      const k = 3 * (i + j * around);
      const l = 3 * (((i + around - 1) % around) + j * around), r = 3 * (((i + 1) % around) + j * around);
      const u = 3 * (i + Math.min(rings - 1, j + 1) * around), d = 3 * (i + Math.max(0, j - 1) * around);
      const x = g(k), y = g(k + 1), z = g(k + 2);
      const long = Math.sqrt((n[k] ?? 0) ** 2 + (n[k + 1] ?? 0) ** 2 + (n[k + 2] ?? 0) ** 2) || 1;
      const nx = (out * (n[k] ?? 0)) / long, ny = (out * (n[k + 1] ?? 0)) / long, nz = (out * (n[k + 2] ?? 0)) / long;
      // Neighbours that stand out in front of a point shut it in.
      const mx = (g(l) + g(r) + g(u) + g(d)) / 4 - x, my = (g(l + 1) + g(r + 1) + g(u + 1) + g(d + 1)) / 4 - y, mz = (g(l + 2) + g(r + 2) + g(u + 2) + g(d + 2)) / 4 - z;
      const size = Math.sqrt((g(r) - g(l)) ** 2 + (g(r + 1) - g(l + 1)) ** 2 + (g(r + 2) - g(l + 2)) ** 2) + Math.sqrt((g(u) - g(d)) ** 2 + (g(u + 1) - g(d + 1)) ** 2 + (g(u + 2) - g(d + 2)) ** 2);
      const shut = Math.max(0, (mx * nx + my * ny + mz * nz) / Math.max(1e-6, size));
      b.vertex(x, y, z, nx, ny, nz, part, Math.max(0.3, 1 - 5 * shut));
    }
  }
  for (let j = 0; j + 1 < rings; j += 1) {
    for (let i = 0; i < around; i += 1) {
      const i1 = (i + 1) % around;
      const a = base + i + j * around, q = base + i1 + j * around, c = q + around, d = a + around;
      if (out > 0) b.quad(a, q, c, d);
      else b.quad(a, d, c, q);
    }
  }
  for (const [j, at, sign] of [[0, first, -out], [rings - 1, last, out]] as const) {
    const ring = j * around;
    // The end's own slope, from its ring.
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < around; i += 1) {
      const k = 3 * (i + ring), m = 3 * (((i + 1) % around) + ring);
      nx += (g(k + 1) - g(m + 1)) * (g(k + 2) + g(m + 2));
      ny += (g(k + 2) - g(m + 2)) * (g(k) + g(m));
      nz += (g(k) - g(m)) * (g(k + 1) + g(m + 1));
    }
    const hub = b.vertex(at[0], at[1], at[2], sign * nx, sign * ny, sign * nz, part, 1);
    for (let i = 0; i < around; i += 1) b.vertex(g(3 * (i + ring)), g(3 * (i + ring) + 1), g(3 * (i + ring) + 2), sign * nx, sign * ny, sign * nz, part, 1);
    for (let i = 0; i < around; i += 1) {
      const p0 = hub + 1 + i, p1 = hub + 1 + ((i + 1) % around);
      if (sign > 0) b.triangle(hub, p0, p1);
      else b.triangle(hub, p1, p0);
    }
  }
}

/** The points of a squarish round, as shares of its half width and half height: an ellipse at `power` 2, squarer above it. */
export function round(around: number, power: number): { readonly c: Float64Array; readonly s: Float64Array } {
  const c = new Float64Array(around), s = new Float64Array(around);
  for (let i = 0; i < around; i += 1) {
    const a = (2 * Math.PI * (i + 0.5)) / around;
    c[i] = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / power);
    s[i] = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / power);
  }
  return { c, s };
}

/** A ring of an upright part: its height, its middle, its half width, and how far it reaches forward and back of the middle. */
export type Ring = readonly [y: number, x: number, z: number, w: number, front: number, back?: number];

/** An upright part through its rings. `turn` may move a point of it: it gets the point and gives how far to push it toward the front. */
export function upright(b: MeshBuilder, rings: readonly Ring[], around: number, power: number, part: number, push?: (x: number, y: number, z: number) => number): void {
  const { c, s } = round(around, power);
  skin(b, around, rings.length, (i, j, to, k) => {
    const [y = 0, x = 0, z = 0, w = 0, front = 0, back = front] = rings[j] ?? [];
    const ci = c[i] ?? 0, si = s[i] ?? 0;
    to[k] = x + w * ci;
    to[k + 1] = y;
    to[k + 2] = z + (si > 0 ? front : back) * si;
    if (push) to[k + 2] = (to[k + 2] ?? 0) + push(to[k] ?? 0, y, to[k + 2] ?? 0);
  }, part);
}

/** A part that lies along z: at each `z` its middle x, its foot and its top, its half width. */
export type Lying = readonly [z: number, x: number, foot: number, top: number, w: number];
export function lying(b: MeshBuilder, rings: readonly Lying[], around: number, power: number, part: number, lift?: (x: number, y: number, z: number) => number): void {
  const { c, s } = round(around, power);
  skin(b, around, rings.length, (i, j, to, k) => {
    const [z = 0, x = 0, foot = 0, top = 0, w = 0] = rings[j] ?? [];
    to[k] = x + w * (c[i] ?? 0);
    to[k + 1] = (foot + top) / 2 + ((top - foot) / 2) * (s[i] ?? 0);
    to[k + 2] = z;
    if (lift) to[k + 1] = (to[k + 1] ?? 0) + lift(to[k] ?? 0, to[k + 1] ?? 0, z);
  }, part);
}

/** A block of half width `w` and half depth `d` from y0 to y1, its upright and its upper edges just taken off. */
export function block(builder: MeshBuilder, [w, d]: readonly [number, number], [y0, y1]: readonly [number, number], part: number, [cx, cz]: readonly [number, number] = [0, 0], e = 0.008): void {
  const ring = (y: number, k: number): [number, number, number][] => {
    const [p, q] = [w - k, d - k];
    return [[p, y, q - e], [p, y, -q + e], [p - e, y, -q], [-p + e, y, -q], [-p, y, -q + e], [-p, y, q - e], [-p + e, y, q], [p - e, y, q]].map(([x = 0, h = 0, z = 0]) => [cx + x, h, cz + z]);
  };
  const [foot, brow, top] = [ring(y0, 0), ring(y1 - e, 0), ring(y1, e)];
  const normals = [[1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1]] as const;
  const put = (at: readonly [number, number, number], nx: number, ny: number, nz: number): number => builder.vertex(at[0], at[1], at[2], nx, ny, nz, part, 1);
  for (let i = 0; i < 8; i += 1) {
    const j = (i + 1) % 8;
    const [nx, nz] = normals[i] ?? [0, 0];
    const [a, q, c, f, g, h] = [foot[i], foot[j], brow[j], brow[i], top[j], top[i]];
    if (!a || !q || !c || !f || !g || !h) continue;
    builder.quad(put(a, nx, 0, nz), put(q, nx, 0, nz), put(c, nx, 0, nz), put(f, nx, 0, nz));
    builder.quad(put(f, nx, 1, nz), put(c, nx, 1, nz), put(g, nx, 1, nz), put(h, nx, 1, nz));
  }
  for (const [points, up] of [[top, 1], [foot, -1]] as const) {
    const ids = points.map((p) => put(p, 0, up, 0));
    for (let i = 1; i < 7; i += 1) {
      if (up > 0) builder.triangle(ids[0] ?? 0, ids[i] ?? 0, ids[i + 1] ?? 0);
      else builder.triangle(ids[0] ?? 0, ids[i + 1] ?? 0, ids[i] ?? 0);
    }
  }
}

/** The finished form in the unit box: x and z about their middles, y from the foot. */
export function boxed(builder: MeshBuilder, w: number, h: number, d: number): BufferGeometry {
  const geometry = builder.build().scale(1 / w, 1 / h, 1 / d);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
