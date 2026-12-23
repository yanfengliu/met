/**
 * A mesh pen for the fit-out of the Arms and Armor Court and the Medieval Sculpture Hall. One mesh holds many colours, so all the stone, iron or
 * steel of a room costs one draw call. It writes typed arrays and makes no vectors: the page builds these pieces on its own thread. Busy lines take
 * arrays apart by number, not by a pattern like `[a, b] = …`, which costs 40 to 130 ns an element more in code run a few thousand times.
 *
 * Conventions are the parts library's (../lib/builder.ts, ../lib/sweep.ts): metres, +Y up, faces wound counter-clockwise from their front. The uv of
 * a moulding carries its ornament (./armor-relief.ts): x runs along the strip in strip widths, y is twice the ornament's number plus the place
 * across the strip, 0 to 1. Everything else has uv 0, no ornament.
 */
import { BufferAttribute, BufferGeometry, Color, ShapeUtils, Vector2 } from 'three';
import type { Matrix4 } from 'three';

import { ringOf } from '../lib/profile.js';
import { sheet } from '../lib/sheet.js';
import type { Ring } from '../lib/profile.js';
import { bounded, draped, empty, frameOf, grown, HERE, mirrorOf, moved, spread, triangleOf, turnedRing, within, without, woven } from './armor-frames.js';
import type { Frame, Store } from './armor-frames.js';

export type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];

/** What a part is made of: its reflectance in linear light, its roughness and its metalness. */
export interface Tone {
  readonly rgb: readonly [number, number, number];
  readonly rough: number;
  readonly metal: number;
}

const parsed = new Color();
export function tone(colour: string, rough = 0.6, metal = 0, times = 1): Tone {
  parsed.set(colour);
  return { rgb: [parsed.r * times, parsed.g * times, parsed.b * times], rough, metal };
}

/** A moulding's section, ready to run along a path, and the ornament each of its edges carries. */
export interface Moulding {
  readonly ring: Ring;
  readonly points: readonly P2[];
  readonly closed: boolean;
  readonly ornament: readonly number[];
}

/** A section from its points (the solid on the left of travel, as ../lib/profile.ts has it); `ornament` names the ornament of an edge by its number. */
export function section(points: readonly P2[], ornament: Readonly<Record<number, number>> = {}, closed = true, crease = 40): Moulding {
  const edges = closed ? points.length : points.length - 1;
  return { ring: ringOf({ points, closed }, crease), points, closed, ornament: Array.from({ length: edges }, (_, k) => ornament[k] ?? 0) };
}

/** The arrays a finished pen leaves to the next one, which then need not grow its own. */
let spare: Store | null = null;

export class Pen {
  private p: Float32Array;
  private n: Float32Array;
  private t: Float32Array;
  private c: Uint16Array;
  private ix: Uint32Array;
  private count = 0;
  private used = 0;
  private readonly tones: Tone[] = [];
  private readonly numbers = new Map<Tone, number>();
  private now = 0;
  private f: Frame = HERE;

  constructor() {
    [this.p, this.n, this.t, this.c, this.ix] = spare ?? empty(512, 3072);
    spare = null;
  }

  get vertices(): number { return this.count; }
  get triangles(): number { return this.used / 3; }

  /** Takes out the faces drawn since the triangle `since` that look within 45° of the mesh's way `away`, where no eye is. */
  hide(since: number, away: P3): void { this.used = without(this.p, this.ix, 3 * since, this.used, away); }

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
  at(m: Matrix4 | null): this {
    this.f = m === null ? HERE : frameOf(m);
    return this;
  }

  /** Draws in the frame `m` within the one in use. */
  with(m: Matrix4, draw: () => void): void {
    const held = this.f;
    this.f = within(held, m);
    draw();
    this.f = held;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0): number {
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
    this.t[2 * k] = u;
    this.t[2 * k + 1] = v;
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
      this.t = grown(this.t, new Float32Array(2 * room));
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
   * `uv` gives a point's place in its ornament, and may change the tone for that point.
   */
  skin(nu: number, nv: number, at: (i: number, j: number) => P3, flip = false, uv: ((i: number, j: number) => P2) | null = null): void {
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
    if (uv === null) {
      this.c.fill(this.now, base, base + total);
      this.t.fill(0, 2 * base, 2 * (base + total));
    } else for (let j = 0, k = base, t = 2 * base; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1, k += 1, t += 2) { const q = uv(i, j); this.t[t] = q[0]; this.t[t + 1] = q[1]; this.c[k] = this.now; }
    draped(g, nu, nv, flip, this.f, this.p, this.n, base);
    this.used = woven(nu, nv, flip, base, this.ix, this.used);
    this.count = base + total;
  }

  /** A turned piece about the local Y axis: its section as [radius, height] points, from the foot up; a radius of 0 closes it there. */
  lathe(points: readonly P2[], sides: number, crease = 50, from = 0, sweep = 2 * Math.PI): void {
    const { verts, edges } = turnedRing(points, crease);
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

  /** A round bar along `path`, `r` its radius, or one at each point; `closed` joins its ends, otherwise they are flat, or a point where the radius is 0. */
  tube(path: readonly P3[], r: number | readonly number[], sides: number, closed = false): void {
    const count = path.length;
    const point = (i: number): P3 => path[closed ? (i + count) % count : Math.min(count - 1, Math.max(0, i))] ?? [0, 0, 0];
    let ux = 0, uy = 0, uz = 0;
    const base = this.count;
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
        this.vertex(c[0] + radius * nx, c[1] + radius * ny, c[2] + radius * nz, nx, ny, nz);
      }
    }
    for (let i = 0; i < (closed ? count : count - 1); i += 1) {
      const a = base + i * sides;
      const b = base + ((i + 1) % count) * sides;
      for (let k = 0; k < sides; k += 1) this.quad(a + k, a + ((k + 1) % sides), b + ((k + 1) % sides), b + k);
    }
    if (closed) return;
    const ends = typeof r === 'number' ? [r, r] : [r[0] ?? 0, r[count - 1] ?? 0];
    if ((ends[0] ?? 0) > 1e-6) for (let k = 1; k + 1 < sides; k += 1) this.tri(base, base + k + 1, base + k);
    const top = base + (count - 1) * sides;
    if ((ends[1] ?? 0) > 1e-6) for (let k = 1; k + 1 < sides; k += 1) this.tri(top, top + k, top + k + 1);
  }

  /** A flat board: its outline in the local XY plane, counter-clockwise, from z0 to z1. `faces` picks what is drawn: 'f'ront (z1), 'b'ack (z0), 's'ides. */
  board(outline: readonly P2[], z0: number, z1: number, faces = 'fbs', holes: readonly (readonly P2[])[] = []): void {
    const flat = [outline, ...holes].map((ring) => ring.map((q) => new Vector2(q[0], q[1])));
    const all = flat.flat();
    const [contour = [], ...cut] = flat;
    const cuts = faces.includes('f') || faces.includes('b') ? ShapeUtils.triangulateShape(contour, cut) : [];
    for (const [z, front] of [[z1, true], [z0, false]] as const) {
      if (!faces.includes(front ? 'f' : 'b')) continue;
      const base = this.count;
      for (const q of all) this.vertex(q.x, q.y, z, 0, 0, front ? 1 : -1);
      for (const { 0: a = 0, 1: b = 0, 2: c = 0 } of cuts) {
        const qa = all[a], qb = all[b], qc = all[c];
        if (qa === undefined || qb === undefined || qc === undefined) continue;
        const left = (qb.x - qa.x) * (qc.y - qa.y) - (qc.x - qa.x) * (qb.y - qa.y) > 0;
        if (left === front) this.tri(base + a, base + b, base + c);
        else this.tri(base + a, base + c, base + b);
      }
    }
    if (!faces.includes('s')) return;
    for (const ring of flat) {
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % ring.length] ?? a;
        this.side(a.x, a.y, z1, a.x, a.y, z0, b.x, b.y, z0, b.x, b.y, z1, b.y - a.y, a.x - b.x, 0);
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
    const { ring, ornament, points } = moulding;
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
      ring.edges.forEach((edge, e) => {
        const lo = ring.verts[edge[0]], hi = ring.verts[edge[1]];
        if (lo === undefined || hi === undefined) return;
        const width = Math.hypot(hi.d - lo.d, hi.y - lo.y) || 1;
        const kind = 2 * (ornament[e] ?? 0);
        const put = (v: typeof lo, last: boolean, across: number): number => {
          const s = last ? length + v.d * end : v.d * start;
          return this.vertex(a[0] + tx * s + nx * v.d, y + v.y, a[1] + tz * s + nz * v.d, nx * v.nd, v.ny, nz * v.nd, kind > 0 ? s / width : 0, kind > 0 ? kind + across : 0);
        };
        this.quad(put(lo, false, 0), put(lo, true, 0), put(hi, true, 1), put(hi, false, 1));
      });
      if (closed || !moulding.closed) continue;
      const [ex, ez] = [tx * length, tz * length];
      if (k === 0) this.cap(points, a[0], y, a[1], nx, nz, false);
      if (k === stretches - 1) this.cap(points, a[0] + ex, y, a[1] + ez, nx, nz, true);
    }
  }

  private cap(points: readonly P2[], x: number, y: number, z: number, nx: number, nz: number, last: boolean): void {
    const contour = points.map((q) => new Vector2(q[0], q[1]));
    const s = last ? 1 : -1;
    const base = this.count;
    // Out of the path's end: travel is up × out.
    for (const q of contour) this.vertex(x + nx * q.x, y + q.y, z + nz * q.x, s * nz, 0, -s * nx);
    for (const { 0: a = 0, 1: b = 0, 2: c = 0 } of ShapeUtils.triangulateShape(contour, [])) {
      const qa = contour[a], qb = contour[b], qc = contour[c];
      if (qa === undefined || qb === undefined || qc === undefined) continue;
      const left = (qb.x - qa.x) * (qc.y - qa.y) - (qc.x - qa.x) * (qb.y - qa.y) > 0;
      if (left !== last) this.tri(base + a, base + b, base + c);
      else this.tri(base + a, base + c, base + b);
    }
  }

  /** Copies a part of the library, moved by `matrix`, in the tone in use. */
  add(geometry: BufferGeometry, matrix: Matrix4): void {
    const [p, n] = [geometry.getAttribute('position').array, geometry.getAttribute('normal').array];
    const base = this.count;
    this.lay(p, n, 0, p.length / 3, frameOf(matrix));
    this.c.fill(this.now, base, this.count);
    const index = geometry.getIndex()?.array ?? Uint32Array.from({ length: p.length / 3 }, (_, k) => k);
    this.weave(index, 0, index.length / 3, base);
  }

  /** Takes `count` vertices of a mesh from its vertex `from` on, moved by the frame `f`; their tones and ornament are the caller's to fill in. */
  private lay(p: ArrayLike<number>, n: ArrayLike<number>, from: number, count: number, f: Frame): void {
    this.room(count, 0);
    moved(p, n, from, count, f, this.p, this.n, this.count);
    this.count += count;
  }

  /** Takes the triangles `from` to `to` (one past the last) of a mesh's index, their corners `move` further on. */
  private weave(index: ArrayLike<number>, from: number, to: number, move: number): void {
    this.room(0, 3 * (to - from));
    const { ix } = this;
    let at = this.used;
    for (let k = 3 * from; k < 3 * to; k += 1, at += 1) ix[at] = (index[k] ?? 0) + move;
    this.used = at;
  }

  /** Copies what another pen drew, with its tones and its ornament, moved by `matrix`, or into the frame in use. */
  join(from: Pen, matrix?: Matrix4): void {
    const tone = this.now;
    const tones = from.tones.map((own) => this.use(own).now);
    this.now = tone;
    const base = this.count;
    this.lay(from.p, from.n, 0, from.count, matrix === undefined ? this.f : frameOf(matrix));
    this.t.set(from.t.subarray(0, 2 * from.count), 2 * base);
    for (let k = 0; k < from.count; k += 1) this.c[base + k] = tones[from.c[k] ?? 0] ?? 0;
    this.weave(from.ix, 0, from.used / 3, base);
  }

  /** Draws, and copies what was drawn as a mirror shows it that stands across one of the frame's axes at `at`. */
  twin(draw: () => void, axis: 'x' | 'y' | 'z' = 'x', at = 0): void {
    const [first, corner] = [this.count, this.used];
    draw();
    const [base, last] = [this.count, this.used];
    this.room(base - first, last - corner);
    moved(this.p, this.n, first, base - first, mirrorOf(this.f, axis, at), this.p, this.n, base);
    this.t.copyWithin(2 * base, 2 * first, 2 * base);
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

  /**
   * Copies the faces of an armour's far form (../collection/armour/far.ts) whose corners are the vertices `from` to `to`, whole plates of it, moved by
   * `matrix` over the pen's own frame, their colours times `tint`.
   */
  graft(geometry: BufferGeometry, from: number, to: number, matrix: Matrix4, tint: P3 = [1, 1, 1]): void {
    const read = (name: string): ArrayLike<number> => (geometry.getAttribute(name) as BufferAttribute).array;
    const [p, n, c, f, index] = [read('position'), read('normal'), read('color'), read('armourFinish'), geometry.getIndex()?.array ?? []];
    const lit = (byte: number, k: 0 | 1 | 2): number => Math.min(1, ((byte / 255) ** 2) * tint[k]);
    const base = this.count;
    this.lay(p, n, from, to - from, within(this.f, matrix));
    // A plate's vertices are of one finish: look a finish up only where it changes.
    let last = -1, own = 0;
    const known = new Map<number, number>();
    for (let k = from, a = 3 * from, b = 2 * from; k < to; k += 1, a += 3, b += 2) {
      const code = ((((c[a] ?? 0) * 256 + (c[a + 1] ?? 0)) * 256 + (c[a + 2] ?? 0)) * 256 + (f[b] ?? 0)) * 256 + (f[b + 1] ?? 0);
      if (code !== last) {
        last = code;
        let made = known.get(code);
        if (made === undefined) {
          made = this.tones.push({ rgb: [lit(c[a] ?? 0, 0), lit(c[a + 1] ?? 0, 1), lit(c[a + 2] ?? 0, 2)], rough: (f[b] ?? 0) / 255, metal: (f[b + 1] ?? 0) / 255 }) - 1;
          known.set(code, made);
        }
        own = made;
      }
      this.c[base + k - from] = own;
    }
    this.weave(index, triangleOf(index, from), triangleOf(index, to), base - from);
  }

  private shape(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.p.slice(0, 3 * this.count), 3));
    geometry.setAttribute('normal', new BufferAttribute(this.n.slice(0, 3 * this.count), 3));
    const index = this.ix.subarray(0, this.used);
    geometry.setIndex(new BufferAttribute(this.count > 65535 ? index.slice() : new Uint16Array(index), 1));
    return geometry;
  }

  /** The mesh with its bounds; the pen is empty after it. */
  private finished(geometry: BufferGeometry): BufferGeometry {
    bounded(geometry, this.p, this.count);
    spare = [this.p, this.n, this.t, this.c, this.ix];
    [this.p, this.n, this.t, this.c, this.ix] = empty(0, 0);
    this.count = this.used = 0;
    return geometry;
  }

  /** For a material that takes its colour, and its ornament, from the mesh (./armor-relief.ts). */
  stone(): BufferGeometry {
    const geometry = this.shape();
    geometry.setAttribute('uv', new BufferAttribute(this.t.slice(0, 2 * this.count), 2));
    geometry.setAttribute('color', new BufferAttribute(spread(this.c, this.count, this.tones.length === 0 ? [1, 1, 1] : this.tones.flatMap(({ rgb }) => rgb), 3, new Float32Array(3 * this.count)), 3));
    return this.finished(geometry);
  }

  /** For the armours' far material (../collection/armour/far.ts): the square roots of the colours as bytes, and roughness and metalness. */
  arms(): BufferGeometry {
    const geometry = this.shape();
    const byte = (v: number): number => Math.round(255 * v);
    const colours = this.tones.flatMap(({ rgb }) => rgb.map((v) => byte(Math.sqrt(v))));
    geometry.setAttribute('color', new BufferAttribute(spread(this.c, this.count, colours, 3, new Uint8Array(3 * this.count)), 3, true));
    const finishes = this.tones.flatMap(({ rough, metal }) => [byte(rough), byte(metal)]);
    geometry.setAttribute('armourFinish', new BufferAttribute(spread(this.c, this.count, finishes, 2, new Uint8Array(2 * this.count)), 2, true));
    return this.finished(geometry);
  }
}

const made = new Map<string, BufferGeometry>();
/** What `make` returns, made once for `key`: equal keys batch into one mesh. */
export function drawnOnce(key: string, make: () => BufferGeometry): BufferGeometry {
  let geometry = made.get(key);
  if (geometry === undefined) {
    geometry = make();
    made.set(key, geometry);
  }
  return geometry;
}
/** A pen's mesh in stone (./armor-relief.ts), closed. */
export const drawnSolid = (key: string, draw: (pen: Pen) => void): BufferGeometry => drawnOnce(key, () => {
  const pen = new Pen();
  draw(pen);
  return pen.stone();
});
/** The same whose faces enclose nothing: a sheet. */
export const drawn = (key: string, draw: (pen: Pen) => void): BufferGeometry => sheet(drawnSolid(key, draw));
