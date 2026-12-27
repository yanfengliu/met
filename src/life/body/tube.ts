/**
 * A tube: an elliptical section that changes along a straight axis, with its own reach to the front, back, outer and inner side.
 * The trunk, neck, thighs, shins, upper arms and forearms are tubes. The same tubes shape the skin that shows and hold the clothes out while they settle.
 */
import type { V3 } from '../rig/skeleton.js';

/** One section: how far along the axis (metres), then its reach outward, inward, to the front and to the back, and how far its middle is shifted to the front. */
export type Section = readonly [s: number, out: number, inner: number, front: number, back: number, shift?: number];

const STEP = 0.01;
const FIELDS = 5;

export interface Hit {
  /** Signed distance to the surface, negative inside. */
  d: number;
  nx: number;
  ny: number;
  nz: number;
}

export class Tube {
  private readonly table: Float64Array;
  private readonly rows: number;
  readonly start: number;
  readonly end: number;
  /** The widest reach anywhere: a point is at least as far off as it is outside a round of this size. */
  private readonly widest: number;

  /**
   * `x` points outward, `y` along the tube and `z` to the front. `power` squares the section off: 2 is an ellipse.
   * Sections are joined by a smooth curve through them (monotone between neighbours, so no reach overshoots).
   */
  constructor(readonly origin: V3, readonly x: V3, readonly y: V3, readonly z: V3, sections: readonly Section[], readonly power = 2) {
    const first = sections[0], last = sections[sections.length - 1];
    if (first === undefined || last === undefined || sections.length < 2) throw new Error('A tube needs two sections or more');
    this.start = first[0];
    this.end = last[0];
    this.rows = Math.max(2, Math.ceil((this.end - this.start) / STEP) + 1);
    this.table = new Float64Array(this.rows * FIELDS);
    for (let i = 0; i < this.rows; i++) {
      const s = this.start + ((this.end - this.start) * i) / (this.rows - 1);
      for (let f = 0; f < FIELDS; f++) this.table[i * FIELDS + f] = through(sections, s, f + 1);
    }
    this.widest = Math.max(...sections.map(([, ...reach]) => Math.max(reach[0], reach[1], reach[2], reach[3]) + Math.abs(reach[4] ?? 0))) * (power === 2 ? 1 : 2 ** (0.5 - 1 / power));
  }

  /** The value of one field at `s` along the tube, held at its ends. */
  private at(s: number, field: number): number {
    const u = Math.min(1, Math.max(0, (s - this.start) / (this.end - this.start))) * (this.rows - 1);
    const i = Math.min(this.rows - 2, Math.floor(u)), f = u - i;
    const a = this.table[i * FIELDS + field] ?? 0, b = this.table[(i + 1) * FIELDS + field] ?? 0;
    return a + (b - a) * f;
  }

  /** The point `grow` metres off the surface at `s` along the tube and `angle` round it: 0 is the front, a quarter turn the outer side. */
  point(s: number, angle: number, grow = 0): V3 {
    const sn = Math.sin(angle), cs = Math.cos(angle);
    const rx = this.at(s, sn >= 0 ? 0 : 1) + grow, rz = this.at(s, cs >= 0 ? 2 : 3) + grow;
    const k = this.power === 2 ? 1 : (Math.abs(sn) ** this.power + Math.abs(cs) ** this.power) ** (-1 / this.power);
    return this.world(rx * sn * k, s, rz * cs * k + this.at(s, 4));
  }

  world(a: number, s: number, c: number): V3 {
    const { origin: o, x, y, z } = this;
    return [o[0] + x[0] * a + y[0] * s + z[0] * c, o[1] + x[1] * a + y[1] * s + z[1] * c, o[2] + x[2] * a + y[2] * s + z[2] * c];
  }

  /** The nearest surface to a point, by its section: exact on the surface, an estimate off it that far away never falls short by more than the tube is wide. The ends are flat. */
  hit(px: number, py: number, pz: number, into: Hit): Hit {
    const { origin: o, x, y, z, table, rows } = this, long = this.end - this.start;
    const dx = px - o[0], dy = py - o[1], dz = pz - o[2];
    const s = dx * y[0] + dy * y[1] + dz * y[2];
    const a = dx * x[0] + dy * x[1] + dz * x[2];
    // Cloth asks this millions of times while it settles: the row of the table is found once for all its fields.
    const t = Math.min(1, Math.max(0, (s - this.start) / long)) * (rows - 1), row = Math.min(rows - 2, Math.floor(t)), on = t - row, k = row * FIELDS;
    const c = dx * z[0] + dy * z[1] + dz * z[2] - between(table, k + 4, on);
    const fx = a >= 0 ? 0 : 1, fz = c >= 0 ? 2 : 3;
    const rx = between(table, k + fx, on), rz = between(table, k + fz, on);
    const u = Math.abs(a) / rx, v = Math.abs(c) / rz, n = this.power;
    const rho = n === 2 ? Math.sqrt(u * u + v * v) : (u ** n + v ** n) ** (1 / n);
    const r = Math.sqrt(a * a + c * c);
    if (rho < 1e-6) {
      into.d = -Math.min(rx, rz);
      into.nx = z[0];
      into.ny = z[1];
      into.nz = z[2];
      return into;
    }
    // The gradient of rho across the section, and along the tube from how the section grows.
    const gu = n === 2 ? u / rho : (u / rho) ** (n - 1), gv = n === 2 ? v / rho : (v / rho) ** (n - 1);
    let ga = (Math.sign(a) * gu) / rx, gc = (Math.sign(c) * gv) / rz;
    const h = 0.006;
    const inside = s > this.start && s < this.end;
    let drx = 0, drz = 0;
    if (inside) {
      const t1 = Math.min(1, Math.max(0, (s + h - this.start) / long)) * (rows - 1), r1 = Math.min(rows - 2, Math.floor(t1)), k1 = r1 * FIELDS, t0 = Math.min(1, Math.max(0, (s - h - this.start) / long)) * (rows - 1), r0 = Math.min(rows - 2, Math.floor(t0)), k0 = r0 * FIELDS;
      drx = (between(table, k1 + fx, t1 - r1) - between(table, k0 + fx, t0 - r0)) / (2 * h);
      drz = (between(table, k1 + fz, t1 - r1) - between(table, k0 + fz, t0 - r0)) / (2 * h);
    }
    // The slope is the surface's own, below the point: seen from far off a steep end counts for no more than it does close by.
    let gs = -(gu * u * drx) / (rx * rho) - (gv * v * drz) / (rz * rho);
    const g = Math.sqrt(ga * ga + gc * gc + gs * gs);
    ga /= g;
    gc /= g;
    gs /= g;
    into.d = inside ? Math.max((rho - 1) / g, r - this.widest) : r * (1 - 1 / rho);
    if (!inside) {
      const past = s <= this.start ? this.start - s : s - this.end, off = Math.max(0, into.d), far = Math.sqrt(past * past + off * off) + 1e-9;
      into.d = far;
      ga *= off / far;
      gc *= off / far;
      gs = ((s <= this.start ? -1 : 1) * past) / far;
    }
    into.nx = x[0] * ga + y[0] * gs + z[0] * gc;
    into.ny = x[1] * ga + y[1] * gs + z[1] * gc;
    into.nz = x[2] * ga + y[2] * gs + z[2] * gc;
    return into;
  }
}

/** A field of the table at `k`, `on` of the way to the same field of the next row. */
function between(table: Float64Array, k: number, on: number): number {
  const a = table[k] ?? 0;
  return a + ((table[k + FIELDS] ?? 0) - a) * on;
}

/** A monotone cubic through the sections' field `f` at `s`. */
function through(sections: readonly Section[], s: number, f: number): number {
  const n = sections.length;
  let k = 0;
  while (k < n - 2 && (sections[k + 1]?.[0] ?? 0) < s) k++;
  const val = (i: number): number => sections[i]?.[f] ?? 0;
  const at = (i: number): number => sections[i]?.[0] ?? 0;
  const slope = (i: number): number => (val(i + 1) - val(i)) / (at(i + 1) - at(i));
  const tangent = (i: number): number => {
    if (i <= 0) return slope(0);
    if (i >= n - 1) return slope(n - 2);
    const a = slope(i - 1), b = slope(i);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = at(k + 1) - at(k), t = Math.min(1, Math.max(0, (s - at(k)) / h));
  const t2 = t * t, t3 = t2 * t;
  return val(k) * (2 * t3 - 3 * t2 + 1) + tangent(k) * h * (t3 - 2 * t2 + t) + val(k + 1) * (3 * t2 - 2 * t3) + tangent(k + 1) * h * (t3 - t2);
}
