/**
 * Field: a solid as an ordered list of simple masses (ellipsoids, round cones with elliptical sections, rounded boxes, half-spaces), each joined to
 * what came before by a smooth union, cut out of it by a smooth subtraction, or used to clip it. `eval` gives a signed distance, negative inside.
 * A mass may taper away with distance from a point (a stub of a neighbouring limb, there only to shape the joint) and may carry a displacement of its
 * own surface (hair, folds, a break). Masses are kept in flat arrays; `cull` picks those that can matter in a region, and the hot loop reads only them.
 */
import { clamp, I3 } from './vec.js';
import type { M3, V3 } from './vec.js';

export const UNION = 0;
export const CARVE = 1;
export const CLIP = 2;
/** Marks in the list where limbs that stand `apart` part from their body, where the next of them starts, and where they are put together. */
const PART = 3;
const NEXT = 4;
const MEET = 5;

const ELLIPSOID = 0;
const CONE = 1;
const BOX = 2;
const HALF = 3;
const LOFT = 4;
/** A loft's station: centre, tangent, side axis, front axis, half width, front depth, back depth, front exponent, back exponent. */
export const STATION = 17;
/** The frame of a mass that hangs: its y axis straight down. */
const DOWN: M3 = [
  [1, 0, 0],
  [0, -1, 0],
  [0, 0, -1],
];

/** A displacement of a mass's surface: metres outward at a point of space. */
export type Disp = (x: number, y: number, z: number) => number;

export interface MassOptions {
  /** How the mass meets what came before: joined (the default), cut out, or clipping. */
  readonly op?: number;
  /** The blend's width in metres. */
  readonly k?: number;
  /** The mass shrinks away between `r0` and `r1` metres from `c`. */
  readonly taper?: { readonly c: V3; readonly r0: number; readonly r1: number } | undefined;
  /** Displaces the mass's own surface outward, within `reach` metres of it. */
  readonly disp?: Disp;
  readonly reach?: number;
  readonly name?: string;
  /** Whose surface the mass is: a wrap draws only what its owners are nearest to. */
  readonly owner?: number;
}

const STRIDE_M = 12;
const STRIDE_P = 8;

export class Field {
  count = 0;
  private size = 64;
  private kind = new Uint8Array(64);
  private op = new Uint8Array(64);
  private m = new Float64Array(64 * STRIDE_M);
  private par = new Float64Array(64 * STRIDE_P);
  /** Each mass's blend width. */
  k = new Float64Array(64);
  /** Each mass's bounding sphere: centre and radius. Read afresh after adding masses: the array is replaced as the field grows. */
  bs = new Float64Array(64 * 4);
  /** Taper: centre, r0, r1 (r1 = 0 for none) and how far the surface has sunk at r1. */
  private tp = new Float64Array(64 * 6);
  private reach = new Float64Array(64);
  owner = new Uint8Array(64);
  private disp: (Disp | null)[] = [];
  private readonly lofts: Float64Array[] = [];
  readonly names: string[] = [];
  /** Evaluations since the last reset, for the timing report. */
  evals = 0;

  private grow(): void {
    const n = this.size * 2;
    const copy = <T extends Uint8Array | Float64Array>(a: T, per: number): T => {
      const b = new (a.constructor as new (n: number) => T)(n * per);
      b.set(a);
      return b;
    };
    this.kind = copy(this.kind, 1);
    this.op = copy(this.op, 1);
    this.m = copy(this.m, STRIDE_M);
    this.par = copy(this.par, STRIDE_P);
    this.k = copy(this.k, 1);
    this.bs = copy(this.bs, 4);
    this.tp = copy(this.tp, 6);
    this.reach = copy(this.reach, 1);
    this.owner = copy(this.owner, 1);
    this.size = n;
  }

  private push(kind: number, c: V3, basis: M3, par: readonly number[], bound: number, o: MassOptions): number {
    if (this.count === this.size) this.grow();
    const i = this.count++;
    this.kind[i] = kind;
    this.op[i] = o.op ?? UNION;
    const m = this.m;
    const b = i * STRIDE_M;
    // Rows of the world-to-local rotation are the basis's columns.
    for (let r = 0; r < 3; r++) {
      const axis = basis[r] ?? I3[0];
      m[b + r * 3] = axis[0];
      m[b + r * 3 + 1] = axis[1];
      m[b + r * 3 + 2] = axis[2];
    }
    m[b + 9] = c[0];
    m[b + 10] = c[1];
    m[b + 11] = c[2];
    for (let q = 0; q < STRIDE_P; q++) this.par[i * STRIDE_P + q] = par[q] ?? 0;
    this.k[i] = o.k ?? 0;
    const reach = o.disp === undefined ? 0 : (o.reach ?? 0.02);
    this.reach[i] = reach;
    this.disp[i] = o.disp ?? null;
    this.names[i] = o.name ?? '';
    this.owner[i] = o.owner ?? 0;
    this.bs[i * 4] = c[0];
    this.bs[i * 4 + 1] = c[1];
    this.bs[i * 4 + 2] = c[2];
    this.bs[i * 4 + 3] = bound + reach;
    const t = o.taper;
    this.tp[i * 6] = t?.c[0] ?? 0;
    this.tp[i * 6 + 1] = t?.c[1] ?? 0;
    this.tp[i * 6 + 2] = t?.c[2] ?? 0;
    this.tp[i * 6 + 3] = t?.r0 ?? 0;
    this.tp[i * 6 + 4] = t?.r1 ?? 0;
    this.tp[i * 6 + 5] = kind === HALF ? 1 : bound * 1.5;
    return i;
  }

  /** An ellipsoid at `c` with radii along the basis's axes. */
  ellipsoid(c: V3, radii: V3, basis: M3 = I3, o: MassOptions = {}): number {
    return this.push(ELLIPSOID, c, basis, [radii[0], radii[1], radii[2]], Math.max(radii[0], radii[1], radii[2]), o);
  }

  /**
   * A round cone from `a` to `b`: at each end a radius to the side and one to the front, the section an ellipse between them.
   * `basis` has its y axis along a→b; its x axis is the side and its z axis the front.
   */
  cone(a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], basis: M3, o: MassOptions = {}): number {
    const h = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const r1 = Math.max(ra[0], ra[1]);
    const r2 = Math.max(rb[0], rb[1]);
    const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const i = this.push(CONE, a, basis, [h, r1, r2, ra[0] / r1, ra[1] / r1, rb[0] / r2, rb[1] / r2], h / 2 + Math.max(r1, r2), o);
    this.bs[i * 4] = mid[0];
    this.bs[i * 4 + 1] = mid[1];
    this.bs[i * 4 + 2] = mid[2];
    return i;
  }

  /** A box of half sizes `half` along the basis's axes, its edges rounded by `round`. */
  box(c: V3, half: V3, basis: M3 = I3, round = 0, o: MassOptions = {}): number {
    return this.push(BOX, c, basis, [half[0] - round, half[1] - round, half[2] - round, round], Math.hypot(half[0], half[1], half[2]), o);
  }

  /**
   * The half-space behind the plane through `p` whose outward normal is the basis's y axis. Unbounded and never culled, unless `within` a ball:
   * then it is the half-space inside the ball and all of space outside it, so a clip by it cuts only what is in the ball.
   */
  half(p: V3, basis: M3, o: MassOptions = {}, within?: { readonly c: V3; readonly r: number }): number {
    if (within === undefined) return this.push(HALF, p, basis, [], 1e9, o);
    const i = this.push(HALF, p, basis, [within.c[0], within.c[1], within.c[2], within.r], within.r, o);
    this.bs[i * 4] = within.c[0];
    this.bs[i * 4 + 1] = within.c[1];
    this.bs[i * 4 + 2] = within.c[2];
    return i;
  }

  /**
   * A loft: sections along a spine, each a superellipse with a half width, a depth to the front and one to the back and an exponent for each
   * (2 an ellipse, less a pointed prow, more a box), as `STATION` numbers a station; the sections between stations go evenly from one to the
   * next, so give stations close enough for the spine's bends. `grow` moves the whole surface out (in, if negative). The distance is measured
   * along the section's radius, exact on the surface.
   */
  loft(stations: Float64Array, grow = 0, o: MassOptions = {}): number {
    const n = Math.floor(stations.length / STATION);
    const e = (n - 1) * STATION;
    const c: V3 = [((stations[0] ?? 0) + (stations[e] ?? 0)) / 2, ((stations[1] ?? 0) + (stations[e + 1] ?? 0)) / 2, ((stations[2] ?? 0) + (stations[e + 2] ?? 0)) / 2];
    let bound = 0;
    for (let i = 0; i < n; i++) {
      const a = i * STATION;
      const r = Math.max(stations[a + 12] ?? 0, stations[a + 13] ?? 0, stations[a + 14] ?? 0) + Math.max(0, grow);
      bound = Math.max(bound, Math.hypot((stations[a] ?? 0) - c[0], (stations[a + 1] ?? 0) - c[1], (stations[a + 2] ?? 0) - c[2]) + r);
    }
    this.lofts.push(stations);
    return this.push(LOFT, c, I3, [this.lofts.length - 1, n, grow], bound, o);
  }

  private loftAt(s: Float64Array, n: number, grow: number, x: number, y: number, z: number): number {
    const last = n - 1;
    const e = last * STATION;
    const ax = s[0] ?? 0;
    const ay = s[1] ?? 0;
    const az = s[2] ?? 0;
    const bx = (s[e] ?? 0) - ax;
    const by = (s[e + 1] ?? 0) - ay;
    const bz = (s[e + 2] ?? 0) - az;
    // The station whose plane holds the point: from the chord, then two steps along the spine itself.
    let u = (((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz)) * last;
    let a = 0;
    let f = 0;
    let px = 0;
    let py = 0;
    let pz = 0;
    let along = 0;
    for (let it = 0; it < 3; it++) {
      if (u < 0) u = 0;
      else if (u > last) u = last;
      const i = u >= last ? last - 1 : Math.floor(u);
      f = u - i;
      a = i * STATION;
      const b = a + STATION;
      const sx = (s[b] ?? 0) - (s[a] ?? 0);
      const sy = (s[b + 1] ?? 0) - (s[a + 1] ?? 0);
      const sz = (s[b + 2] ?? 0) - (s[a + 2] ?? 0);
      px = x - ((s[a] ?? 0) + sx * f);
      py = y - ((s[a + 1] ?? 0) + sy * f);
      pz = z - ((s[a + 2] ?? 0) + sz * f);
      along = px * ((s[a + 3] ?? 0) + ((s[b + 3] ?? 0) - (s[a + 3] ?? 0)) * f) + py * ((s[a + 4] ?? 0) + ((s[b + 4] ?? 0) - (s[a + 4] ?? 0)) * f) + pz * ((s[a + 5] ?? 0) + ((s[b + 5] ?? 0) - (s[a + 5] ?? 0)) * f);
      if (it < 2) u += along / Math.sqrt(sx * sx + sy * sy + sz * sz);
    }
    const b = a + STATION;
    const at = (k: number): number => (s[a + k] ?? 0) + ((s[b + k] ?? 0) - (s[a + k] ?? 0)) * f;
    const qx = px * at(6) + py * at(7) + pz * at(8);
    const qz = px * at(9) + py * at(10) + pz * at(11);
    const front = qz >= 0;
    const w = at(12) + grow;
    const depth = (front ? at(13) : at(14)) + grow;
    const nn = front ? at(15) : at(16);
    const rho = (Math.abs(qx / w) ** nn + Math.abs(qz / depth) ** nn) ** (1 / nn);
    const dr = rho > 1e-6 ? Math.sqrt(qx * qx + qz * qz) * (1 - 1 / rho) : -Math.min(w, depth);
    // Past either end the loft is closed flat.
    const over = u <= 0 ? -along : u >= last ? along : 0;
    return over > 0 ? (dr > 0 ? Math.sqrt(dr * dr + over * over) : over) : dr;
  }

  /**
   * Cloth over this field's own joined masses, added to `cloth`: each mass grown by `thick` and joined with a blend of at least `k`; and, with
   * `falls`, what hangs from it: a column from the mass straight down to the height `hem`, since cloth falls from whatever holds it out. Masses
   * that only visit this field (tapered) and cuts are left out, and so is a mass `keep` refuses (by its bounding ball).
   */
  drape(cloth: Field, thick: number, k: number, hem: number, falls: boolean, keep: (c: V3, r: number) => boolean, o: MassOptions = {}): void {
    const m = this.m;
    const par = this.par;
    for (let i = 0; i < this.count; i++) {
      const kind = this.kind[i];
      if (this.op[i] !== UNION || (this.tp[i * 6 + 4] ?? 0) > 0 || kind === HALF || kind === LOFT) continue;
      if (!keep([this.bs[i * 4] ?? 0, this.bs[i * 4 + 1] ?? 0, this.bs[i * 4 + 2] ?? 0], this.bs[i * 4 + 3] ?? 0)) continue;
      const b = i * STRIDE_M;
      const p = i * STRIDE_P;
      const axis = (r: number): V3 => [m[b + r * 3] ?? 0, m[b + r * 3 + 1] ?? 0, m[b + r * 3 + 2] ?? 0];
      const basis: M3 = [axis(0), axis(1), axis(2)];
      const c: V3 = [m[b + 9] ?? 0, m[b + 10] ?? 0, m[b + 11] ?? 0];
      const opts = { ...o, k: Math.max(this.k[i] ?? 0, k) };
      // What hangs from a level section with radii rx, rz along the mass's own x and z axes, centred at `q`.
      const hang = (q: V3, rx: number, rz: number): void => {
        if (!falls || q[1] <= hem) return;
        const ex = Math.hypot(basis[0][0] * rx, basis[2][0] * rz);
        const ez = Math.hypot(basis[0][2] * rx, basis[2][2] * rz);
        cloth.cone(q, [q[0], hem, q[2]], [ex, ez], [ex, ez], DOWN, opts);
      };
      if (kind === ELLIPSOID) {
        const r: V3 = [(par[p] ?? 0) + thick, (par[p + 1] ?? 0) + thick, (par[p + 2] ?? 0) + thick];
        cloth.ellipsoid(c, r, basis, opts);
        if (falls && c[1] > hem) {
          const ex = Math.hypot(basis[0][0] * r[0], basis[1][0] * r[1], basis[2][0] * r[2]);
          const ez = Math.hypot(basis[0][2] * r[0], basis[1][2] * r[1], basis[2][2] * r[2]);
          cloth.cone(c, [c[0], hem, c[2]], [ex, ez], [ex, ez], DOWN, opts);
        }
      } else if (kind === CONE) {
        const h = par[p] ?? 0;
        const r1 = par[p + 1] ?? 0;
        const r2 = par[p + 2] ?? 0;
        const ra: [number, number] = [(par[p + 3] ?? 1) * r1 + thick, (par[p + 4] ?? 1) * r1 + thick];
        const rb: [number, number] = [(par[p + 5] ?? 1) * r2 + thick, (par[p + 6] ?? 1) * r2 + thick];
        const e: V3 = [c[0] + basis[1][0] * h, c[1] + basis[1][1] * h, c[2] + basis[1][2] * h];
        cloth.cone(c, e, ra, rb, basis, opts);
        hang(c, ra[0], ra[1]);
        hang(e, rb[0], rb[1]);
      } else {
        const round = (par[p + 3] ?? 0) + thick;
        const half: V3 = [(par[p] ?? 0) + round, (par[p + 1] ?? 0) + round, (par[p + 2] ?? 0) + round];
        cloth.box(c, half, basis, round, opts);
        hang(c, half[0], half[2]);
      }
    }
  }

  /** Adds limbs that each join what stands so far, but not one another: where two of them touch there is a crease and no fillet. */
  apart(...limbs: readonly (() => void)[]): void {
    limbs.forEach((limb, i) => {
      this.push(HALF, [0, 0, 0], I3, [], 1e9, { op: i === 0 ? PART : NEXT });
      limb();
    });
    this.push(HALF, [0, 0, 0], I3, [], 1e9, { op: MEET });
  }

  /** The masses that can matter within `r` of a point: their indices into `out`, and how many. */
  cull(cx: number, cy: number, cz: number, r: number, out: Int32Array): number {
    let n = 0;
    const bs = this.bs;
    for (let i = 0; i < this.count; i++) {
      const dx = (bs[i * 4] ?? 0) - cx;
      const dy = (bs[i * 4 + 1] ?? 0) - cy;
      const dz = (bs[i * 4 + 2] ?? 0) - cz;
      const reach = r + (bs[i * 4 + 3] ?? 0) + (this.k[i] ?? 0) + 0.01;
      if (dx * dx + dy * dy + dz * dz <= reach * reach) out[n++] = i;
    }
    return n;
  }

  /**
   * Those of the first `n` masses of `list` that can still matter within `r` of a point, into `out`, which may be `list` itself. A fillet is as wide as the later of its
   * two masses asks, so the list is read from its end. A mass's own distance changes by hardly more than a metre a metre, but for its displacement; tapered ones stay.
   */
  sift(list: Int32Array, n: number, x: number, y: number, z: number, r: number, out: Int32Array): number {
    let first = n;
    let wide = 0;
    for (let q = n - 1; q >= 0; q--) {
      const i = list[q] ?? 0;
      if (this.op[i] === UNION && this.kind[i] !== HALF && this.tp[i * 6 + 4] === 0) {
        const k = this.k[i] ?? 0;
        const widest = k > wide ? k : wide;
        if (this.mass(i, x, y, z) > 1.05 * r + 1.45 * widest + 2 * (this.reach[i] ?? 0)) continue;
        wide = widest;
      }
      out[--first] = i;
    }
    for (let q = first; q < n; q++) out[q - first] = out[q] ?? 0;
    return n - first;
  }

  /** Every mass, as a list for `evalList`. */
  all(): Int32Array {
    return Int32Array.from({ length: this.count }, (_, i) => i);
  }

  /** The distance of mass `i` alone at a point. */
  private mass(i: number, x: number, y: number, z: number): number {
    const m = this.m;
    const b = i * STRIDE_M;
    const px = x - (m[b + 9] ?? 0);
    const py = y - (m[b + 10] ?? 0);
    const pz = z - (m[b + 11] ?? 0);
    const qx = (m[b] ?? 0) * px + (m[b + 1] ?? 0) * py + (m[b + 2] ?? 0) * pz;
    const qy = (m[b + 3] ?? 0) * px + (m[b + 4] ?? 0) * py + (m[b + 5] ?? 0) * pz;
    const qz = (m[b + 6] ?? 0) * px + (m[b + 7] ?? 0) * py + (m[b + 8] ?? 0) * pz;
    const par = this.par;
    const p = i * STRIDE_P;
    let d: number;
    switch (this.kind[i]) {
      case ELLIPSOID: {
        const rx = par[p] ?? 1;
        const ry = par[p + 1] ?? 1;
        const rz = par[p + 2] ?? 1;
        const ax = qx / rx;
        const ay = qy / ry;
        const az = qz / rz;
        const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
        const bx = ax / rx;
        const by = ay / ry;
        const bz = az / rz;
        const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
        d = k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
        break;
      }
      case CONE: {
        const h = par[p] ?? 1;
        const r1 = par[p + 1] ?? 1;
        const r2 = par[p + 2] ?? 1;
        const t = clamp(qy / h, 0, 1);
        const ex = (par[p + 3] ?? 1) + ((par[p + 5] ?? 1) - (par[p + 3] ?? 1)) * t;
        const ez = (par[p + 4] ?? 1) + ((par[p + 6] ?? 1) - (par[p + 4] ?? 1)) * t;
        const sx = qx / ex;
        const sz = qz / ez;
        const q = Math.sqrt(sx * sx + sz * sz);
        const bb = (r1 - r2) / h;
        const aa = Math.sqrt(Math.max(1 - bb * bb, 1e-6));
        const kk = -q * bb + qy * aa;
        if (kk < 0) d = Math.sqrt(q * q + qy * qy) - r1;
        else if (kk > aa * h) d = Math.sqrt(q * q + (qy - h) * (qy - h)) - r2;
        else d = q * aa + qy * bb - r1;
        d *= ex < ez ? ex : ez;
        break;
      }
      case BOX: {
        const dx = Math.abs(qx) - (par[p] ?? 0);
        const dy = Math.abs(qy) - (par[p + 1] ?? 0);
        const dz = Math.abs(qz) - (par[p + 2] ?? 0);
        const ox = dx > 0 ? dx : 0;
        const oy = dy > 0 ? dy : 0;
        const oz = dz > 0 ? dz : 0;
        const inside = Math.max(dx, dy, dz);
        d = Math.sqrt(ox * ox + oy * oy + oz * oz) + (inside < 0 ? inside : 0) - (par[p + 3] ?? 0);
        break;
      }
      case LOFT:
        d = this.loftAt(this.lofts[par[p] ?? 0] ?? new Float64Array(STATION * 2), par[p + 1] ?? 2, par[p + 2] ?? 0, x, y, z);
        break;
      default: {
        d = qy;
        const r = par[p + 3] ?? 0;
        if (r > 0) {
          const far = r - Math.sqrt((x - (par[p] ?? 0)) ** 2 + (y - (par[p + 1] ?? 0)) ** 2 + (z - (par[p + 2] ?? 0)) ** 2);
          if (far < d) d = far;
        }
      }
    }
    const r1 = this.tp[i * 6 + 4] ?? 0;
    if (r1 > 0) {
      const tx = x - (this.tp[i * 6] ?? 0);
      const ty = y - (this.tp[i * 6 + 1] ?? 0);
      const tz = z - (this.tp[i * 6 + 2] ?? 0);
      const r0 = this.tp[i * 6 + 3] ?? 0;
      const u = clamp((Math.sqrt(tx * tx + ty * ty + tz * tz) - r0) / (r1 - r0), 0, 1);
      d += (this.tp[i * 6 + 5] ?? 0) * u * u * (3 - 2 * u) + (u >= 1 ? 1 : 0);
    }
    const f = this.disp[i];
    if (f != null && Math.abs(d) < (this.reach[i] ?? 0) * 2.5) d -= f(x, y, z);
    return d;
  }

  /** The signed distance at a point, from the masses listed in `list[0..n)` (in their own order). */
  evalList(list: Int32Array, n: number, x: number, y: number, z: number): number {
    this.evals++;
    let d = 1e9;
    let body = 1e9;
    let limbs = 1e9;
    for (let q = 0; q < n; q++) {
      const i = list[q] ?? 0;
      const di = this.mass(i, x, y, z);
      const k = this.k[i] ?? 0;
      const op = this.op[i];
      if (op === UNION) {
        if (k > 0) {
          const h = k - Math.abs(d - di);
          d = (d < di ? d : di) - (h > 0 ? (h * h) / (4 * k) : 0);
        } else if (di < d) d = di;
      } else if (op === CARVE || op === CLIP) {
        const c = op === CARVE ? -di : di;
        if (k > 0) {
          const h = k - Math.abs(d - c);
          d = (d > c ? d : c) + (h > 0 ? (h * h) / (4 * k) : 0);
        } else if (c > d) d = c;
      } else if (op === PART) {
        body = d;
        limbs = 1e9;
      } else if (op === NEXT) {
        if (d < limbs) limbs = d;
        d = body;
      } else if (limbs < d) d = limbs;
    }
    return d;
  }

  /**
   * How much nearer a point is to the masses of the owners marked in `mine`, blended together as the field blends them, than to the other owners'
   * masses blended likewise, among those listed: positive on the surface those owners make, negative on their neighbours', and nought along the
   * middle of the fillet between the two. (Each mass's own bare distance would not do: a fillet's surface is far from every mass that makes it,
   * and a small mass near it would be nearest.)
   */
  ownGap(list: Int32Array, n: number, x: number, y: number, z: number, mine: Uint8Array): number {
    this.evals++;
    let own = 1e9;
    let other = 1e9;
    for (let q = 0; q < n; q++) {
      const i = list[q] ?? 0;
      if (this.op[i] !== UNION) continue;
      const di = this.mass(i, x, y, z);
      const k = this.k[i] ?? 0;
      if (mine[this.owner[i] ?? 0] === 1) {
        const h = k - Math.abs(own - di);
        own = (own < di ? own : di) - (h > 0 && k > 0 ? (h * h) / (4 * k) : 0);
      } else {
        const h = k - Math.abs(other - di);
        other = (other < di ? other : di) - (h > 0 && k > 0 ? (h * h) / (4 * k) : 0);
      }
    }
    return other - own;
  }

  /** The listed masses joined and cut with no blending: what occlusion is measured against. */
  solidList(list: Int32Array, n: number, x: number, y: number, z: number): number {
    this.evals++;
    let d = 1e9;
    let cut = -1e9;
    for (let q = 0; q < n; q++) {
      const i = list[q] ?? 0;
      const op = this.op[i];
      if (op !== UNION && op !== CARVE) continue;
      const di = this.mass(i, x, y, z);
      if (op === UNION) {
        if (di < d) d = di;
      } else if (-di > cut) cut = -di;
    }
    return d > cut ? d : cut;
  }
}
