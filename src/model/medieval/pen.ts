/**
 * The mesh pen of the medieval galleries: the marks of ../mmw/armor-mesh.ts with the same numbers (./pen.test.ts), in a module that loads no three.js, so that one
 * of the page's helpers can draw these rooms while the page builds the rest (../../viewer/help.ts). It places what it draws by the armour kit's matrices
 * (../collection/armour/vec.ts) or three.js's, covers flat outlines itself, and hands its mesh over as bytes.
 *
 * Conventions are that pen's: metres, +Y up, faces wound counter-clockwise from their front.
 */
import { linearOfHex } from '../collection/armour/vec.js';
import { ringOf } from '../lib/profile.js';
import type { Ring } from '../lib/profile.js';
import { covered } from './cover.js';

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];
/** A matrix that places something, column by column. */
interface Placing { readonly elements: ArrayLike<number> }

/** What a part is made of: its reflectance in linear light, its roughness and its metalness. */
export interface Tone {
  readonly rgb: P3;
  readonly rough: number;
  readonly metal: number;
}
export function tone(colour: string, rough = 0.6, metal = 0, times = 1): Tone {
  const [r, g, b] = linearOfHex(colour);
  return { rgb: [r * times, g * times, b * times], rough, metal };
}

/** A moulding's section, ready to run along a path (the solid on the left of travel, as ../lib/profile.ts has it). */
export interface Moulding {
  readonly ring: Ring;
  readonly points: readonly P2[];
  readonly closed: boolean;
}
export const section = (points: readonly P2[], closed = true, crease = 40): Moulding => ({ ring: ringOf({ points, closed }, crease), points, closed });

/** A frame's axes and origin. */
export interface Frame {
  readonly xx: number; readonly xy: number; readonly xz: number;
  readonly yx: number; readonly yy: number; readonly yz: number;
  readonly zx: number; readonly zy: number; readonly zz: number;
  readonly x: number; readonly y: number; readonly z: number;
}

const frameOf = ({ elements: e }: Placing): Frame => ({
  xx: e[0] ?? 0, xy: e[1] ?? 0, xz: e[2] ?? 0, yx: e[4] ?? 0, yy: e[5] ?? 0, yz: e[6] ?? 0, zx: e[8] ?? 0, zy: e[9] ?? 0, zz: e[10] ?? 0, x: e[12] ?? 0, y: e[13] ?? 0, z: e[14] ?? 0,
});
const HERE: Frame = { xx: 1, xy: 0, xz: 0, yx: 0, yy: 1, yz: 0, zx: 0, zy: 0, zz: 1, x: 0, y: 0, z: 0 };

/** The frame `m` within the frame `f`. */
function within(f: Frame, m: Placing): Frame {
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
function mirrorOf(f: Frame, axis: 'x' | 'y' | 'z', at: number): Frame {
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
function moved(p: ArrayLike<number>, n: ArrayLike<number>, from: number, count: number, f: Frame, toP: Float32Array, toN: Float32Array, to: number): void {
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
function draped(g: Float64Array, nu: number, nv: number, flip: boolean, f: Frame, p: Float32Array, n: Float32Array, base: number): void {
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
function woven(nu: number, nv: number, flip: boolean, base: number, ix: Uint32Array, at: number): number {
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

/** `from` moved into the larger `to`. */
function grown<T extends Float32Array | Uint16Array | Uint32Array>(from: T, to: T): T {
  to.set(from);
  return to;
}

/** How a mesh's bytes begin: its vertices, its index's corners, its box's lower and upper corners and the radius about its middle, as 64-bit numbers. */
export const HEAD = 9;
/** What follows: 32-bit places and ways, 16-bit colours in linear light, roughness and metalness as bytes, and the index, each on a multiple of four bytes. */
export const four = (bytes: number): number => 4 * Math.ceil(bytes / 4);

export class Pen {
  private p = new Float32Array(3 * 4096);
  private n = new Float32Array(3 * 4096);
  private c = new Uint16Array(4096);
  private ix = new Uint32Array(6 * 4096);
  private count = 0;
  private used = 0;
  private readonly tones: Tone[] = [];
  private readonly numbers = new Map<Tone, number>();
  private now = 0;
  private f: Frame = HERE;

  get triangles(): number { return this.used / 3; }

  /** What follows is made of `t`. */
  use(t: Tone): this {
    let k = this.numbers.get(t);
    if (k === undefined) {
      k = this.tones.push(t) - 1;
      this.numbers.set(t, k);
    }
    this.now = k;
    return this;
  }

  /** What follows stands in the frame `m` (a turn, a move, an even scale), or in the mesh's own. */
  at(m: Placing | null): this {
    this.f = m === null ? HERE : frameOf(m);
    return this;
  }

  /** Draws in the frame `m` within the one in use. */
  with(m: Placing, draw: () => void): void {
    const held = this.f;
    this.f = within(held, m);
    draw();
    this.f = held;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
    const k = this.count;
    if (k >= this.c.length) this.room(1, 0);
    const { p, n, f } = this;
    const a = 3 * k;
    p[a] = f.xx * x + f.yx * y + f.zx * z + f.x;
    p[a + 1] = f.xy * x + f.yy * y + f.zy * z + f.y;
    p[a + 2] = f.xz * x + f.yz * y + f.zz * z + f.z;
    const wx = f.xx * nx + f.yx * ny + f.zx * nz;
    const wy = f.xy * nx + f.yy * ny + f.zy * nz;
    const wz = f.xz * nx + f.yz * ny + f.zz * nz;
    const l = Math.sqrt(wx * wx + wy * wy + wz * wz);
    if (l > 1e-12) {
      n[a] = wx / l; n[a + 1] = wy / l; n[a + 2] = wz / l;
    } else [n[a], n[a + 1], n[a + 2]] = [0, 1, 0];
    this.c[k] = this.now;
    this.count = k + 1;
    return k;
  }

  /** Makes room for so many vertices and numbers of the index more. */
  private room(vertices: number, corners: number): void {
    if (this.count + vertices > this.c.length) {
      const room = Math.max(4 * this.c.length, this.count + vertices);
      this.p = grown(this.p, new Float32Array(3 * room));
      this.n = grown(this.n, new Float32Array(3 * room));
      this.c = grown(this.c, new Uint16Array(room));
    }
    if (this.used + corners > this.ix.length) this.ix = grown(this.ix, new Uint32Array(Math.max(4 * this.ix.length, this.used + corners)));
  }

  tri(a: number, b: number, c: number): void {
    if (this.used + 3 > this.ix.length) this.room(0, 3);
    this.ix[this.used] = a;
    this.ix[this.used + 1] = b;
    this.ix[this.used + 2] = c;
    this.used += 3;
  }

  quad(a: number, b: number, c: number, d: number): void {
    if (this.used + 6 > this.ix.length) this.room(0, 6);
    const { ix, used } = this;
    ix[used] = ix[used + 3] = a;
    ix[used + 1] = b;
    ix[used + 2] = ix[used + 4] = c;
    ix[used + 5] = d;
    this.used = used + 6;
  }

  /** A flat convex face, its corners counter-clockwise from its front. */
  face(points: readonly P3[]): void {
    let nx = 0, ny = 0, nz = 0;
    let last = points[points.length - 1];
    for (const q of points) {
      if (last === undefined) break;
      nx += (last[1] - q[1]) * (last[2] + q[2]);
      ny += (last[2] - q[2]) * (last[0] + q[0]);
      nz += (last[0] - q[0]) * (last[1] + q[1]);
      last = q;
    }
    const first = this.count;
    for (const q of points) this.vertex(q[0], q[1], q[2], nx, ny, nz);
    for (let k = 1; k + 1 < points.length; k += 1) this.tri(first, first + k, first + k + 1);
  }

  /** A box; `skip` leaves out hidden sides: a small letter the lower side on that axis, a capital the upper. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, skip = ''): void {
    if (!skip.includes('X')) this.side(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0);
    if (!skip.includes('x')) this.side(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0);
    if (!skip.includes('Y')) this.side(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0);
    if (!skip.includes('y')) this.side(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0);
    if (!skip.includes('Z')) this.side(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1);
    if (!skip.includes('z')) this.side(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0, 0, -1);
  }

  private side(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number, nx: number, ny: number, nz: number): void {
    const k = this.vertex(ax, ay, az, nx, ny, nz);
    this.vertex(bx, by, bz, nx, ny, nz);
    this.vertex(cx, cy, cz, nx, ny, nz);
    this.vertex(dx, dy, dz, nx, ny, nz);
    this.quad(k, k + 1, k + 2, k + 3);
  }

  /**
   * A curved patch, `at(i, j)` its points for i in 0..nu and j in 0..nv, smooth; its front is the side ∂i × ∂j points to, or the other with `flip`.
   * `tint` may change the tone for a point.
   */
  skin(nu: number, nv: number, at: (i: number, j: number) => P3, flip = false, tint: ((i: number, j: number) => unknown) | null = null): void {
    const w = nu + 1, total = w * (nv + 1);
    const g = new Float64Array(3 * total);
    for (let j = 0, k = 0; j <= nv; j += 1) {
      for (let i = 0; i <= nu; i += 1, k += 3) {
        const q = at(i, j);
        g[k] = q[0];
        g[k + 1] = q[1];
        g[k + 2] = q[2];
      }
    }
    this.room(total, 6 * nu * nv);
    const base = this.count;
    if (tint === null) this.c.fill(this.now, base, base + total);
    else for (let j = 0, k = base; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1, k += 1) { tint(i, j); this.c[k] = this.now; }
    draped(g, nu, nv, flip, this.f, this.p, this.n, base);
    this.used = woven(nu, nv, flip, base, this.ix, this.used);
    this.count = base + total;
  }

  /** A turned piece about the local Y axis: its section as [radius, height] points, from the foot up; a radius of 0 closes it there. */
  lathe(points: readonly P2[], sides: number, crease = 50, from = 0, sweep = 2 * Math.PI): void {
    const { verts, edges } = ringOf({ points, closed: false }, crease);
    const full = Math.abs(sweep - 2 * Math.PI) < 1e-9;
    const columns = full ? sides : sides + 1;
    const base = this.count;
    for (let k = 0; k < columns; k += 1) {
      const a = from + (sweep * k) / sides;
      const cos = Math.cos(a), sin = Math.sin(a);
      for (const v of verts) this.vertex(v.d * cos, v.y, -v.d * sin, v.nd * cos, v.ny, -v.nd * sin);
    }
    for (let k = 0; k < sides; k += 1) {
      const a = base + k * verts.length;
      const b = base + ((k + 1) % columns) * verts.length;
      for (const { 0: i, 1: j } of edges) {
        if ((verts[i]?.d ?? 0) < 1e-9) this.tri(a + i, b + j, a + j);
        else if ((verts[j]?.d ?? 0) < 1e-9) this.tri(a + i, b + i, a + j);
        else this.quad(a + i, b + i, b + j, a + j);
      }
    }
  }

  /**
   * A round bar along `path`, `r` its radius, or one at each point; `closed` joins its ends, otherwise they are flat, or a point where the radius is 0. Its flat
   * ends have ways of their own, where the shared pen shades them as its side: here sleeves, paws and muzzles show them.
   */
  tube(path: readonly P3[], r: number | readonly number[], sides: number, closed = false): void {
    const count = path.length;
    const point = (i: number): P3 => path[closed ? (i + count) % count : Math.min(count - 1, Math.max(0, i))] ?? [0, 0, 0];
    let ux = 0, uy = 0, uz = 0;
    const base = this.count;
    const ends: [P3[], P3[]] = [[], []];
    for (let i = 0; i < count; i += 1) {
      const a = point(i - 1), b = point(i + 1), c = point(i);
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= l; ty /= l; tz /= l;
      if (i === 0) { const level = Math.abs(ty) < 0.9; ux = level ? -tz : 1; uy = 0; uz = level ? tx : 0; }
      const along = ux * tx + uy * ty + uz * tz;
      ux -= along * tx; uy -= along * ty; uz -= along * tz;
      const ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      const radius = typeof r === 'number' ? r : r[i] ?? 0;
      for (let k = 0; k < sides; k += 1) {
        const angle = (2 * Math.PI * k) / sides;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const nx = ux * cos + vx * sin, ny = uy * cos + vy * sin, nz = uz * cos + vz * sin;
        const [x, y, z] = [c[0] + radius * nx, c[1] + radius * ny, c[2] + radius * nz];
        this.vertex(x, y, z, nx, ny, nz);
        if (radius > 1e-6 && i === 0) ends[0].unshift([x, y, z]);
        if (radius > 1e-6 && i === count - 1) ends[1].push([x, y, z]);
      }
    }
    for (let i = 0; i < (closed ? count : count - 1); i += 1) {
      const a = base + i * sides;
      const b = base + ((i + 1) % count) * sides;
      for (let k = 0; k < sides; k += 1) this.quad(a + k, a + ((k + 1) % sides), b + ((k + 1) % sides), b + k);
    }
    if (closed) return;
    for (const end of ends) if (end.length > 2) this.face(end);
  }

  /** A flat board: its outline in the local XY plane, counter-clockwise, from z0 to z1. `faces` picks what is drawn: 'f'ront (z1), 'b'ack (z0), 's'ides. */
  board(outline: readonly P2[], z0: number, z1: number, faces = 'fbs', holes: readonly (readonly P2[])[] = []): void {
    const rings = [outline, ...holes];
    const all = rings.flat();
    const cuts = faces.includes('f') || faces.includes('b') ? covered(rings) : [];
    for (const [z, front] of [[z1, true], [z0, false]] as const) {
      if (!faces.includes(front ? 'f' : 'b')) continue;
      const base = this.count;
      for (const q of all) this.vertex(q[0], q[1], z, 0, 0, front ? 1 : -1);
      for (const [a, b, c] of cuts) this.tri(base + a, base + (front ? b : c), base + (front ? c : b));
    }
    if (!faces.includes('s')) return;
    for (const ring of rings) {
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % ring.length] ?? a;
        this.side(a[0], a[1], z1, a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, b[1] - a[1], a[0] - b[0], 0);
      });
    }
  }

  /**
   * A moulding along straight stretches of a level path at height `y`, mitred at its corners: its section stands out to the right of travel. An open path's
   * ends are flat.
   */
  run(path: readonly P2[], y: number, moulding: Moulding, closed = false): void {
    const count = path.length;
    const stretches = closed ? count : count - 1;
    const { ring, points } = moulding;
    const dirs = Array.from({ length: stretches }, (_, k): P2 => {
      const a = path[k] ?? [0, 0], b = path[(k + 1) % count] ?? [0, 0];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    });
    // How far along the path a corner moves a point, for each metre the point stands out.
    const mitre = (before: number, after: number): number => {
      const a = dirs[(before + stretches) % stretches], b = dirs[after % stretches];
      if (a === undefined || b === undefined) return 0;
      return (a[1] * b[0] - a[0] * b[1]) / (1 + a[0] * b[0] + a[1] * b[1]);
    };
    for (let k = 0; k < stretches; k += 1) {
      const a = path[k] ?? [0, 0], b = path[(k + 1) % count] ?? [0, 0];
      const { 0: tx, 1: tz } = dirs[k] ?? [1, 0];
      const nx = -tz, nz = tx;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const start = closed || k > 0 ? -mitre(k - 1, k) : 0;
      const end = closed || k + 1 < stretches ? mitre(k, k + 1) : 0;
      for (const [from, to] of ring.edges) {
        const lo = ring.verts[from], hi = ring.verts[to];
        if (lo === undefined || hi === undefined) continue;
        const put = (v: typeof lo, last: boolean): number => {
          const s = last ? length + v.d * end : v.d * start;
          return this.vertex(a[0] + tx * s + nx * v.d, y + v.y, a[1] + tz * s + nz * v.d, nx * v.nd, v.ny, nz * v.nd);
        };
        this.quad(put(lo, false), put(lo, true), put(hi, true), put(hi, false));
      }
      if (closed || !moulding.closed) continue;
      const [ex, ez] = [tx * length, tz * length];
      if (k === 0) this.cap(points, a[0], y, a[1], nx, nz, false);
      if (k === stretches - 1) this.cap(points, a[0] + ex, y, a[1] + ez, nx, nz, true);
    }
  }

  private cap(points: readonly P2[], x: number, y: number, z: number, nx: number, nz: number, last: boolean): void {
    const s = last ? 1 : -1;
    const base = this.count;
    // Out of the path's end: travel is up × out.
    for (const q of points) this.vertex(x + nx * q[0], y + q[1], z + nz * q[0], s * nz, 0, -s * nx);
    for (const [a, b, c] of covered([points])) this.tri(base + a, base + (last ? c : b), base + (last ? b : c));
  }
  /** Draws, and copies what was drawn as a mirror shows it that stands across one of the frame's axes at `at`. */
  twin(draw: () => void, axis: 'x' | 'y' | 'z' = 'x', at = 0): void {
    const [first, corner] = [this.count, this.used];
    draw();
    const [base, last] = [this.count, this.used];
    this.room(base - first, last - corner);
    moved(this.p, this.n, first, base - first, mirrorOf(this.f, axis, at), this.p, this.n, base);
    this.c.copyWithin(base, first, base);
    this.count = 2 * base - first;
    const [ix, move] = [this.ix, base - first];
    // A mirror turns every face round.
    for (let k = corner, to = last; k < last; k += 3, to += 3) {
      ix[to] = (ix[k] ?? 0) + move;
      ix[to + 1] = (ix[k + 2] ?? 0) + move;
      ix[to + 2] = (ix[k + 1] ?? 0) + move;
    }
    this.used = 2 * last - corner;
  }

  /** The mesh, its bounds before it. */
  packed(): Uint8Array {
    const { count, used, p, tones } = this;
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let k = 0; k < 3 * count; k += 1) {
      const v = p[k] ?? 0, a = k % 3;
      if (v < (low[a] ?? 0)) low[a] = v;
      if (v > (high[a] ?? 0)) high[a] = v;
    }
    const mid = low.map((v, a) => (v + (high[a] ?? 0)) / 2);
    let far = 0;
    for (let k = 0; k < 3 * count; k += 3) far = Math.max(far, ((p[k] ?? 0) - (mid[0] ?? 0)) ** 2 + ((p[k + 1] ?? 0) - (mid[1] ?? 0)) ** 2 + ((p[k + 2] ?? 0) - (mid[2] ?? 0)) ** 2);
    const [ways, colours] = [8 * HEAD + 12 * count, 8 * HEAD + 24 * count];
    const finishes = colours + four(6 * count), corners = finishes + four(2 * count);
    const bytes = new Uint8Array(corners + 4 * used);
    new Float64Array(bytes.buffer, 0, HEAD).set([count, used, ...low, ...high, Math.sqrt(far)]);
    new Float32Array(bytes.buffer, 8 * HEAD, 3 * count).set(p.subarray(0, 3 * count));
    new Float32Array(bytes.buffer, ways, 3 * count).set(this.n.subarray(0, 3 * count));
    const colour = new Uint16Array(bytes.buffer, colours, 3 * count);
    const linear = tones.map(({ rgb }) => rgb.map((v) => Math.round(Math.min(1, v) * 65535)));
    const finish = tones.map(({ rough, metal }) => [Math.round(255 * rough), Math.round(255 * metal)]);
    for (let k = 0; k < count; k += 1) {
      const t = this.c[k] ?? 0;
      colour.set(linear[t] ?? [0, 0, 0], 3 * k);
      bytes.set(finish[t] ?? [0, 0], finishes + 2 * k);
    }
    new Uint32Array(bytes.buffer, corners, used).set(this.ix.subarray(0, used));
    return bytes;
  }
}
