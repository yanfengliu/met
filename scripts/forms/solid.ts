/**
 * A work's near form as solid cells of its box, which its far shapes are made from: turned in rings (./rings.ts) or pared down from a closed skin (./pare.ts).
 * The form is marked into cells, the air is let in from every side but below, and what it does not reach is solid; gaps of a few cells close. The skin is
 * drawn round the solid, then drawn back onto the form itself.
 */
import type { FormShape } from '../../src/build/forms.js';
import type { Size } from '../../src/model/galleries/forms/work.js';

/** A closed mesh in metres, on the middle of its foot. */
export interface Skin { readonly position: number[]; readonly index: number[] }

/** The cells of a work's box, `PAD` of air round them; `spots` holds points of the form in cells, by cell. */
export interface Grid { readonly solid: Uint8Array; readonly spots: ReadonlyMap<number, readonly number[]>; readonly wide: readonly [number, number, number]; readonly n: readonly number[]; readonly size: readonly number[] }

const LONG = 56, LEAST = 12;
export const PAD = 4;

export function solidOf({ position, index }: Pick<FormShape, 'position' | 'index'>, { w, h, d }: Size, shut = 2): Grid {
  const longest = Math.max(w, h, d), n = [w, h, d].map((v) => Math.max(LEAST, Math.round((LONG * v) / longest))), size = [w, h, d], low = [-w / 2, 0, -d / 2];
  const [nx = 1, ny = 1, nz = 1] = n.map((v) => v + 2 * PAD), at = (x: number, y: number, z: number): number => x + nx * (y + ny * z), cells = nx * ny * nz;
  const mark = new Uint8Array(cells), p = (v: number, k: number): number => (((position[3 * v + k] ?? 0) - (low[k] ?? 0)) / (size[k] ?? 1)) * (n[k] ?? 1);
  /** Points of the form in cells, by cell. */
  const spots = new Map<number, number[]>();
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] ?? 0, b = index[t + 1] ?? 0, c = index[t + 2] ?? 0, A = [p(a, 0), p(a, 1), p(a, 2)], B = [p(b, 0), p(b, 1), p(b, 2)], C = [p(c, 0), p(c, 1), p(c, 2)];
    const far = (u: number[], v: number[]): number => Math.hypot((u[0] ?? 0) - (v[0] ?? 0), (u[1] ?? 0) - (v[1] ?? 0), (u[2] ?? 0) - (v[2] ?? 0)), steps = Math.max(1, Math.min(80, Math.ceil(2.2 * Math.max(far(A, B), far(B, C), far(C, A)))));
    for (let i = 0; i <= steps; i += 1) for (let j = 0; j <= steps - i; j += 1) {
      const u = i / steps, v = j / steps, q = [0, 1, 2].map((k) => (A[k] ?? 0) * (1 - u - v) + (B[k] ?? 0) * u + (C[k] ?? 0) * v), [x = 0, y = 0, z = 0] = q.map((o, k) => PAD + Math.max(0, Math.min((n[k] ?? 1) - 1, Math.floor(o)))), cell = at(x, y, z);
      mark[cell] = 1;
      const list = spots.get(cell);
      if (!list) spots.set(cell, q); else if (list.length < 60) list.push(...q);
    }
  }
  const solid = closed(mark, nx, ny, nz, shut);
  square(solid, nx, ny, nz);
  return { solid, spots, wide: [nx, ny, nz], n, size };
}

/** The cells the air does not reach: it stops `shut` cells short of the form, so narrow gaps stay shut, and does not come from below. */
function closed(mark: Uint8Array, nx: number, ny: number, nz: number, shut: number): Uint8Array {
  const more = (from: Uint8Array): Uint8Array => { let out = from; for (let k = 0; k < shut; k += 1) out = grown(out, nx, ny, nz); return out; }, wide = more(mark), air = new Uint8Array(mark.length), queue: number[] = [], up = nx, deep = nx * ny;
  for (let z = 0; z < nz; z += 1) for (let y = PAD; y < ny; y += 1) for (let x = 0; x < nx; x += 1) if (x === 0 || z === 0 || x === nx - 1 || z === nz - 1 || y === ny - 1) { const i = x + nx * (y + ny * z); if (!wide[i]) { air[i] = 1; queue.push(i); } }
  for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
    const x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / deep);
    const go = (j: number, ok: boolean): void => { if (ok && !air[j] && !wide[j]) { air[j] = 1; queue.push(j); } };
    go(i - 1, x > 0); go(i + 1, x < nx - 1); go(i - up, y > PAD); go(i + up, y < ny - 1); go(i - deep, z > 0); go(i + deep, z < nz - 1);
  }
  const open = more(air), solid = new Uint8Array(mark.length);
  for (let z = 1; z < nz - 1; z += 1) for (let y = PAD; y < ny - 1; y += 1) for (let x = 1; x < nx - 1; x += 1) { const i = x + nx * (y + ny * z); solid[i] = mark[i] || !open[i] ? 1 : 0; }
  return solid;
}

function grown(from: Uint8Array, nx: number, ny: number, nz: number): Uint8Array {
  const out = from.slice();
  for (let z = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) {
    const i = x + nx * (y + ny * z);
    if (from[i]) continue;
    if ((x > 0 && from[i - 1]) || (x < nx - 1 && from[i + 1]) || (y > 0 && from[i - nx]) || (y < ny - 1 && from[i + nx]) || (z > 0 && from[i - nx * ny]) || (z < nz - 1 && from[i + nx * ny])) out[i] = 1;
  }
  return out;
}

/** Fills where two cells meet by an edge or a corner alone, so that the skin nowhere touches itself. */
function square(solid: Uint8Array, nx: number, ny: number, nz: number): void {
  const step = [1, nx, nx * ny];
  for (let round = 0, changed = true; changed && round < 40; round += 1) {
    changed = false;
    for (let z = 1; z < nz - 2; z += 1) for (let y = PAD; y < ny - 2; y += 1) for (let x = 1; x < nx - 2; x += 1) {
      const i = x + nx * (y + ny * z);
      for (const [u, v] of [[0, 1], [1, 2], [0, 2]] as const) {
        const a = step[u] ?? 0, b = step[v] ?? 0, s = [solid[i], solid[i + a], solid[i + b], solid[i + a + b]];
        if (s[0] === s[3] && s[1] === s[2] && s[0] !== s[1]) { for (const j of [i, i + a, i + b, i + a + b]) if (!solid[j]) { solid[j] = 1; break; } changed = true; }
      }
      // Two cells of eight that meet by a corner alone are joined over two others; two hollows that do are parted.
      const eight = Array.from({ length: 8 }, (_, k) => i + (k & 1) + ((k >> 1) & 1) * nx + ((k >> 2) & 1) * nx * ny), full = eight.filter((j) => solid[j]).length;
      if (full !== 2 && full !== 6) continue;
      const k = [0, 1, 2, 3].find((q) => (solid[eight[q] ?? 0] === 1) === (full === 2) && (solid[eight[q ^ 7] ?? 0] === 1) === (full === 2));
      if (k === undefined) continue;
      for (const q of full === 2 ? [k ^ 1, k ^ 3] : [k]) solid[eight[q] ?? 0] = 1;
      changed = true;
    }
  }
}

/** The skin between solid and air, one point a cube of eight cells, drawn back onto the form's own points along its normal. */
export function skinOf({ solid, spots, wide: [nx, ny], n, size }: Grid): Skin {
  const low = [-(size[0] ?? 1) / 2, 0, -(size[2] ?? 1) / 2], id = new Int32Array(solid.length).fill(-1), pts: number[] = [], index: number[] = [], step = [1, nx, nx * ny] as const;
  const corner = (i: number): number => {
    // The cube whose lowest cell is `i`: its point is the mean of where its edges pass from solid to air.
    const known = id[i] ?? -1;
    if (known >= 0) return known;
    let x = 0, y = 0, z = 0, m = 0;
    for (let k = 0; k < 8; k += 1) for (let axis = 0; axis < 3; axis += 1) {
      if ((k >> axis) & 1) continue;
      const a = i + (k & 1) * step[0] + ((k >> 1) & 1) * step[1] + ((k >> 2) & 1) * step[2], b = a + (step[axis] ?? 0);
      if (solid[a] !== solid[b]) { x += (k & 1) + (axis === 0 ? 0.5 : 0); y += ((k >> 1) & 1) + (axis === 1 ? 0.5 : 0); z += ((k >> 2) & 1) + (axis === 2 ? 0.5 : 0); m += 1; }
    }
    const cx = i % nx, cy = Math.floor(i / nx) % ny, cz = Math.floor(i / (nx * ny));
    pts.push(cx + 0.5 + x / m - PAD, cy + 0.5 + y / m - PAD, cz + 0.5 + z / m - PAD);
    return (id[i] = pts.length / 3 - 1);
  };
  for (let i = 0; i < solid.length; i += 1) for (let axis = 0; axis < 3; axis += 1) {
    const j = i + (step[axis] ?? 0);
    if (j >= solid.length || solid[i] === solid[j]) continue;
    const u = step[(axis + 1) % 3] ?? 1, v = step[(axis + 2) % 3] ?? 1, q = [corner(i - u - v), corner(i - v), corner(i), corner(i - u)] as const, [a, b, c, d] = solid[i] ? q : ([q[3], q[2], q[1], q[0]] as const);
    index.push(a, b, c, a, c, d);
  }
  const count = pts.length / 3, beside: number[][] = Array.from({ length: count }, () => []);
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k += 1) beside[index[t + k] ?? 0]?.push(index[t + ((k + 1) % 3)] ?? 0);
  const normals = (): number[] => {
    const out = new Array<number>(pts.length).fill(0);
    for (let t = 0; t < index.length; t += 3) {
      const [a = 0, b = 0, c = 0] = index.slice(t, t + 3).map((v) => 3 * v), g = (v: number, k: number): number => pts[v + k] ?? 0;
      const ux = g(b, 0) - g(a, 0), uy = g(b, 1) - g(a, 1), uz = g(b, 2) - g(a, 2), vx = g(c, 0) - g(a, 0), vy = g(c, 1) - g(a, 1), vz = g(c, 2) - g(a, 2), nn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const v of [a, b, c]) for (let k = 0; k < 3; k += 1) out[v + k] = (out[v + k] ?? 0) + (nn[k] ?? 0);
    }
    return out;
  };
  for (let round = 0; round < 3; round += 1) {
    const N = normals(), was = pts.slice();
    for (let v = 0; v < count; v += 1) {
      const o = 3 * v, nn = [N[o] ?? 0, N[o + 1] ?? 0, N[o + 2] ?? 0], l = Math.hypot(...nn) || 1, x = was[o] ?? 0, y = was[o + 1] ?? 0, z = was[o + 2] ?? 0;
      let best = 6, qx = x, qy = y, qz = z;
      for (let dz = -2; dz <= 1; dz += 1) for (let dy = -2; dy <= 1; dy += 1) for (let dx = -2; dx <= 1; dx += 1) {
        const list = spots.get(PAD + Math.round(x) + dx + nx * (PAD + Math.round(y) + dy + ny * (PAD + Math.round(z) + dz)));
        if (list) for (let k = 0; k < list.length; k += 3) { const px = (list[k] ?? 0) - x, py = (list[k + 1] ?? 0) - y, pz = (list[k + 2] ?? 0) - z, out = (px * (nn[0] ?? 0) + py * (nn[1] ?? 0) + pz * (nn[2] ?? 0)) / l, r = px * px + py * py + pz * pz - 0.6 * out; if (r < best) { best = r; qx = x + px; qy = y + py; qz = z + pz; } }
      }
      const push = Math.max(-1.2, Math.min(0.7, ((qx - x) * (nn[0] ?? 0) + (qy - y) * (nn[1] ?? 0) + (qz - z) * (nn[2] ?? 0)) / l)), near = beside[v] ?? [], ease = round < 2 ? 0.35 : 0.12;
      let mx = 0, my = 0, mz = 0;
      for (const b of near) { mx += was[3 * b] ?? 0; my += was[3 * b + 1] ?? 0; mz += was[3 * b + 2] ?? 0; }
      const m = near.length || 1, tx = mx / m - x, ty = my / m - y, tz = mz / m - z, along = (tx * (nn[0] ?? 0) + ty * (nn[1] ?? 0) + tz * (nn[2] ?? 0)) / l;
      // Evened out along the skin, drawn in across it.
      for (const [k, t] of [tx, ty, tz].entries()) pts[o + k] = (was[o + k] ?? 0) + ease * (t - (along * (nn[k] ?? 0)) / l) + (0.7 * push * (nn[k] ?? 0)) / l;
    }
  }
  return { position: pts.map((v, i) => (low[i % 3] ?? 0) + (v / (n[i % 3] ?? 1)) * (size[i % 3] ?? 1)), index };
}
