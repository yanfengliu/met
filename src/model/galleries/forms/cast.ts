/**
 * The mesh of one work for the eye within a few steps (./near.ts), as it is put together: turned, swept and boxed pieces, and the skins of solid fields
 * (../../collection/roman/nets.ts). Every vertex remembers what it is made of; `shape` stretches the whole to the work's measures, bakes the light its own
 * hollows keep out, ages each material and gives the arrays the detail layer draws. Metres or any other unit while building. Worker-safe.
 */
import type { FormShape } from '../../../build/forms.js';
import { net } from '../../collection/roman/nets.js';
import type { Focus } from '../../collection/roman/nets.js';
import type { Field } from '../../collection/sculpture/field.js';
import { incidentSky } from '../../collection/sculpture/occlusion.js';
import { basisFrom, clamp, I3, linearOfHex, mix, noise, rot, sub } from '../../collection/sculpture/vec.js';
import type { M3, V3 } from '../../collection/sculpture/vec.js';

/** How a material ages: what gathers in its hollows, what wears bright on its ridges, and how its colour drifts. */
export type Age = 'stone' | 'bronze' | 'gilt' | 'wood' | 'clay' | 'glaze' | 'paint' | 'steel' | 'cloth' | 'plain';

export interface Paint {
  readonly hex: string;
  /** What shows in its hollows and where it has worn. */
  readonly under: string;
  readonly rough: number;
  readonly metal: number;
  readonly age: Age;
}

/** A finished set of numbers for a paint. */
interface Mixed {
  readonly rgb: V3;
  readonly under: V3;
  readonly paint: Paint;
}

/** Where a piece is put while it is built: turned by `m`, `s` times the size along each axis, moved to `o`. */
interface Seat {
  readonly o: V3;
  readonly m: M3;
  readonly s: V3;
}

const NONE: Paint = { hex: '#888888', under: '#444444', rough: 0.8, metal: 0, age: 'plain' };
const HERE: Seat = { o: [0, 0, 0], m: I3, s: [1, 1, 1] };
export type V2 = readonly [number, number];
/** Points of a turned piece's outline: radius, height, and whether an edge stands there. */
export type Turned = readonly (readonly [r: number, y: number, edge?: 1])[];

export interface GridOptions {
  /** The columns close on themselves. */
  readonly wrap?: boolean;
  /** The other side is the front. */
  readonly flip?: boolean;
  /** How much of the light reaches a place, by row and column. */
  readonly shade?: (i: number, j: number, p: V3) => number;
  /** The paint at a place, instead of the current one. */
  readonly paint?: (i: number, j: number, p: V3) => Paint;
  /** Each cell is cut between its two hollows, so that bumps at every second crossing stand apart. */
  readonly bumps?: boolean;
  /** Its other side is seen too, as a cloak's or a sail's is: drawn from every so-manieth row and column. */
  readonly lined?: number;
  /** Metres a place lies deeper than asked, its light left as it was: a skin's end that dips under its neighbour's (`lattice` alone). */
  readonly sink?: (i: number, j: number, p: V3) => number;
  /** The way a place faces, given the one its neighbours tell: two skins that cross are lit alike, and no seam is seen (`lattice` alone). */
  readonly slope?: (i: number, j: number, p: V3, n: V3) => V3;
}

export class Cast {
  readonly p: number[] = [];
  readonly n: number[] = [];
  readonly shade: number[] = [];
  readonly made: number[] = [];
  readonly idx: number[] = [];
  private readonly paints: Mixed[] = [];
  private readonly known = new Map<Paint, number>();
  private at = 0;
  private seat = HERE;

  /** `fine` under 1 builds everything in fewer rows and columns: for a crowd, so that the whole stays within one work's limit. */
  constructor(paint: Paint, readonly fine = 1) {
    this.use(paint);
  }

  /** A count of sides or rows at the work's fineness, never under `least`; a count that is small already stays, for it is a shape's own. */
  private few(n: number, least: number): number {
    return this.fine >= 1 || n <= least ? n : Math.max(least, Math.round(n * this.fine));
  }

  /** Only the largest groups need this final reduction. Keep the ends and the join of every surface in place. */
  span(n: number, least: number): number {
    return this.fine >= 0.25 || n <= least ? n : Math.max(least, Math.round(4 * this.fine * n));
  }

  get count(): number {
    return this.p.length / 3;
  }

  /** The paint in hand. */
  get paint(): Paint {
    return this.paints[this.at]?.paint ?? NONE;
  }

  /** The paint of all that follows. */
  use(paint: Paint): this {
    this.at = this.paintOf(paint);
    return this;
  }

  private paintOf(paint: Paint): number {
    const found = this.known.get(paint);
    if (found !== undefined) return found;
    this.paints.push({ rgb: linearOfHex(paint.hex), under: linearOfHex(paint.under), paint });
    this.known.set(paint, this.paints.length - 1);
    return this.paints.length - 1;
  }

  /** Builds with a paint of its own, then goes back to the one before. */
  as(paint: Paint, build: () => void): this {
    const before = this.at;
    this.use(paint);
    build();
    this.at = before;
    return this;
  }

  /** Builds in a place of its own: turned by `m`, then moved to `o`, `s` times the size. */
  put(o: V3, m: M3, s: number | V3, build: () => void): this {
    const before = this.seat, t: V3 = typeof s === 'number' ? [s, s, s] : s;
    const q = rot(before.m, [o[0] * before.s[0], o[1] * before.s[1], o[2] * before.s[2]]);
    const turned: M3 = [rot(before.m, m[0]), rot(before.m, m[1]), rot(before.m, m[2])];
    this.seat = { o: [before.o[0] + q[0], before.o[1] + q[1], before.o[2] + q[2]], m: turned, s: [before.s[0] * t[0], before.s[1] * t[1], before.s[2] * t[2]] };
    build();
    this.seat = before;
    return this;
  }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, shade = 1, made = this.at): number {
    const { o, m, s } = this.seat;
    const px = x * s[0], py = y * s[1], pz = z * s[2];
    this.p.push(
      Math.fround(o[0] + m[0][0] * px + m[1][0] * py + m[2][0] * pz),
      Math.fround(o[1] + m[0][1] * px + m[1][1] * py + m[2][1] * pz),
      Math.fround(o[2] + m[0][2] * px + m[1][2] * py + m[2][2] * pz),
    );
    const a = nx / s[0], b = ny / s[1], c = nz / s[2], l = Math.sqrt(a * a + b * b + c * c) || 1;
    this.n.push((m[0][0] * a + m[1][0] * b + m[2][0] * c) / l, (m[0][1] * a + m[1][1] * b + m[2][1] * c) / l, (m[0][2] * a + m[1][2] * b + m[2][2] * c) / l);
    this.shade.push(shade);
    this.made.push(made);
    return this.p.length / 3 - 1;
  }

  tri(a: number, b: number, c: number): void {
    this.idx.push(a, b, c);
  }

  private apart(a: number, b: number): number {
    const { p } = this, x = (p[3 * a] ?? 0) - (p[3 * b] ?? 0), y = (p[3 * a + 1] ?? 0) - (p[3 * b + 1] ?? 0), z = (p[3 * a + 2] ?? 0) - (p[3 * b + 2] ?? 0);
    return x * x + y * y + z * z;
  }

  /** A quad, counter-clockwise from its front, split along its shorter diagonal; what has no area is left out. */
  quad(a: number, b: number, c: number, d: number): void {
    const least = 1e-13;
    const put = (i: number, j: number, k: number): void => {
      if (this.apart(i, j) > least && this.apart(j, k) > least && this.apart(k, i) > least) this.idx.push(i, j, k);
    };
    if (this.apart(a, c) <= this.apart(b, d)) {
      put(a, b, c);
      put(a, c, d);
    } else {
      put(a, b, d);
      put(b, c, d);
    }
  }

  /** `rows` by `cols` points of a surface, its normals read from the surface itself between them: rows run up, columns to the right seen from the front. */
  grid(rows: number, cols: number, at: (i: number, j: number) => V3, { wrap = false, flip = false, lined = 0, shade, paint }: GridOptions = {}): void {
    const last = rows - 1, across = wrap ? cols : cols - 1;
    rows = this.span(rows, 4);
    cols = this.span(cols, 6);
    const rise = last / (rows - 1), run = across / (wrap ? cols : cols - 1), point = (i: number, j: number): V3 => at(Math.min(last, i * rise), j * run);
    const first = this.count, e = 0.12;
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const o = point(i, j);
        const up = point(Math.min(rows - 1, i + e), j), down = point(Math.max(0, i - e), j);
        const right = point(i, wrap ? j + e : Math.min(cols - 1, j + e)), left = point(i, wrap ? j - e : Math.max(0, j - e));
        const ux = up[0] - down[0], uy = up[1] - down[1], uz = up[2] - down[2], vx = right[0] - left[0], vy = right[1] - left[1], vz = right[2] - left[2];
        let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux;
        if (x * x + y * y + z * z < 1e-20) {
          // The pole of a closed row.
          x = 0;
          y = i > rows / 2 ? 1 : -1;
          z = 0;
          if (flip) y = -y;
        }
        const k = flip ? -1 : 1;
        this.vertex(o[0], o[1], o[2], x * k, y * k, z * k, shade?.(Math.round(i * rise), Math.round(j * run), o) ?? 1, paint ? this.paintOf(paint(Math.round(i * rise), Math.round(j * run), o)) : this.at);
      }
    }
    this.weave(first, rows, cols, wrap, flip);
    if (lined > 0) this.line(first, rows, cols, wrap, flip, lined);
  }

  /**
   * Like `grid`, for a surface that is dear to ask: each half step is asked once, and the normals are read across it. With `down` the rows run from the top
   * downward, as a head's do.
   */
  lattice(rows: number, cols: number, at: (i: number, j: number) => V3, { wrap = false, flip = false, down = false, bumps = false, lined = 0, shade, paint, sink, slope }: GridOptions & { readonly down?: boolean } = {}): void {
    const last = rows - 1, across = wrap ? cols : cols - 1;
    rows = this.span(rows, 4);
    cols = this.span(cols, 6);
    const rise = last / (rows - 1), run = across / (wrap ? cols : cols - 1);
    const wide = wrap ? 2 * cols : 2 * cols - 1, high = 2 * rows - 1, fine = new Float64Array(3 * wide * high), first = this.count;
    for (let i = 0, o = 0; i < high; i += 1) {
      for (let j = 0; j < wide; j += 1, o += 3) {
        // Half steps off both ways are never asked for: neither the vertices nor their slopes need them.
        if (i % 2 === 1 && j % 2 === 1) continue;
        const p = at(Math.min(last, i * rise / 2), j * run / 2);
        fine[o] = p[0];
        fine[o + 1] = p[1];
        fine[o + 2] = p[2];
      }
    }
    const spot = (i: number, j: number): number => 3 * (Math.min(high - 1, Math.max(0, i)) * wide + (wrap ? (j + wide) % wide : Math.min(wide - 1, Math.max(0, j)))), way = flip !== down ? -1 : 1;
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const o = spot(2 * i, 2 * j), up = spot(2 * i + 1, 2 * j), low = spot(2 * i - 1, 2 * j), right = spot(2 * i, 2 * j + 1), left = spot(2 * i, 2 * j - 1);
        const ux = (fine[up] ?? 0) - (fine[low] ?? 0), uy = (fine[up + 1] ?? 0) - (fine[low + 1] ?? 0), uz = (fine[up + 2] ?? 0) - (fine[low + 2] ?? 0);
        const vx = (fine[right] ?? 0) - (fine[left] ?? 0), vy = (fine[right + 1] ?? 0) - (fine[left + 1] ?? 0), vz = (fine[right + 2] ?? 0) - (fine[left + 2] ?? 0);
        let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux;
        if (x * x + y * y + z * z < 1e-18) {
          // A row drawn to one point faces the way the ring beside it does.
          const row = i > 0 ? 2 * i - 1 : 1, side = i > 0 ? 1 : -1;
          x = y = z = 0;
          for (let k = 0; k < (wrap ? cols : cols - 1); k += 1) {
            const a = spot(row, 2 * k), b = spot(row, 2 * k + 2), ax = (fine[a] ?? 0) - (fine[o] ?? 0), ay = (fine[a + 1] ?? 0) - (fine[o + 1] ?? 0), az = (fine[a + 2] ?? 0) - (fine[o + 2] ?? 0), bx = (fine[b] ?? 0) - (fine[o] ?? 0), by = (fine[b + 1] ?? 0) - (fine[o + 1] ?? 0), bz = (fine[b + 2] ?? 0) - (fine[o + 2] ?? 0);
            x += (ay * bz - az * by) * side;
            y += (az * bx - ax * bz) * side;
            z += (ax * by - ay * bx) * side;
          }
          if (x * x + y * y + z * z < 1e-24) { x = z = 0; y = ((i > 0) !== down ? 1 : -1) * way; }
        }
        const ii = Math.round(i * rise), jj = Math.round(j * run);
        const l = way / Math.hypot(x, y, z), on: V3 = [fine[o] ?? 0, fine[o + 1] ?? 0, fine[o + 2] ?? 0], own: V3 = [x * l, y * l, z * l], n = slope?.(ii, jj, on, own) ?? own, deep = sink?.(ii, jj, on) ?? 0, p: V3 = [on[0] - own[0] * deep, on[1] - own[1] * deep, on[2] - own[2] * deep];
        this.vertex(p[0], p[1], p[2], n[0], n[1], n[2], shade?.(ii, jj, p) ?? 1, paint ? this.paintOf(paint(ii, jj, p)) : this.at);
      }
    }
    this.weave(first, rows, cols, wrap, flip !== down, bumps);
    if (lined > 0) this.line(first, rows, cols, wrap, flip !== down, lined);
  }

  /** The other side of a grid whose first vertex is `first`: the same places, turned round, a little darker. */
  private line(first: number, rows: number, cols: number, wrap: boolean, back: boolean, step: number): void {
    const every = (n: number): number[] => { const at: number[] = []; for (let i = 0; i < n - 1; i += step) at.push(i); return [...at, n - 1]; }, is = every(rows), js = every(cols), from = this.count;
    for (const i of is) for (const j of js) {
      const k = first + i * cols + j;
      for (let m = 0; m < 3; m += 1) { this.p.push(this.p[3 * k + m] ?? 0); this.n.push(-(this.n[3 * k + m] ?? 0)); }
      this.shade.push((this.shade[k] ?? 1) * 0.72);
      this.made.push(this.made[k] ?? this.at);
    }
    this.weave(from, is.length, js.length, wrap, !back);
  }

  /** The quads between the rows and columns of a grid whose first vertex is `first`. */
  private weave(first: number, rows: number, cols: number, wrap: boolean, back: boolean, bumps = false): void {
    for (let i = 0; i + 1 < rows; i += 1) {
      for (let j = 0; j < (wrap ? cols : cols - 1); j += 1) {
        const a = first + i * cols + j, b = first + i * cols + ((j + 1) % cols), c = b + cols, d = a + cols;
        if (bumps) {
          const [p, q, r, t] = back ? [a, d, c, b] : [a, b, c, d];
          if ((i + j) % 2 === 0) this.idx.push(p, q, t, q, r, t);
          else this.idx.push(p, q, r, p, r, t);
        } else if (back) this.quad(a, d, c, b);
        else this.quad(a, b, c, d);
      }
    }
  }

  /** A piece turned about its upright axis from the outline `at`, foot first; `bend` moves a finished place. */
  turn(at: Turned, round: number, { from = 0, to = 2 * Math.PI, bend }: { readonly from?: number; readonly to?: number; readonly bend?: (p: V3, a: number, t: number) => V3 } = {}): void {
    const whole = to - from > 6.283, sides = this.few(round, this.fine < 0.22 ? 6 : 8), cols = whole ? sides : sides + 1;
    let start = 0;
    const run = (first: number, last: number): void => {
      const part = at.slice(first, last + 1), low = this.count;
      part.forEach(([r, y], i) => {
        const [r0, y0] = part[Math.max(0, i - 1)] ?? [r, y], [r1, y1] = part[Math.min(part.length - 1, i + 1)] ?? [r, y];
        const nr = y1 - y0, ny = r0 - r1;
        for (let j = 0; j < cols; j += 1) {
          const a = from + ((to - from) * j) / sides, s = Math.sin(a), c = Math.cos(a);
          const p: V3 = [r * s, y, r * c], q = bend?.(p, a, y) ?? p;
          this.vertex(q[0], q[1], q[2], nr * s, ny, nr * c);
        }
      });
      for (let i = 0; i + 1 < part.length; i += 1) {
        for (let j = 0; j < sides; j += 1) {
          const a = low + i * cols + j, b = low + i * cols + ((j + 1) % cols);
          this.quad(a, b, b + cols, a + cols);
        }
      }
    };
    at.forEach(([, , edge], i) => {
      if (i === 0 || (edge !== 1 && i < at.length - 1)) return;
      run(start, i);
      start = i;
    });
  }

  /** A rounded bar through `points` with a radius at each, closed at both ends; `flat` makes it that much thinner toward `front`. */
  bar(points: readonly V3[], radii: readonly number[], round: number, { front = [0, 0, 1], flat = 1, open = false }: { readonly front?: V3; readonly flat?: number; readonly open?: boolean } = {}): void {
    const first = this.count, last = points.length - 1, sides = this.few(round, this.fine < 0.22 ? 4 : 5);
    let z = front;
    points.forEach((p, i) => {
      const m = basisFrom(sub(points[Math.min(last, i + 1)] ?? p, points[Math.max(0, i - 1)] ?? p), z), r = radii[i] ?? radii[0] ?? 0.01;
      z = m[2];
      for (let j = 0; j < sides; j += 1) {
        const a = (2 * Math.PI * j) / sides, s = Math.sin(a), c = Math.cos(a), n = rot(m, [s, 0, c / flat]), q = rot(m, [r * s, 0, r * flat * c]);
        this.vertex(p[0] + q[0], p[1] + q[1], p[2] + q[2], n[0], n[1], n[2]);
      }
    });
    for (let i = 0; i < last; i += 1) {
      for (let j = 0; j < sides; j += 1) {
        const a = first + i * sides + j, b = first + i * sides + ((j + 1) % sides);
        this.quad(a, b, b + sides, a + sides);
      }
    }
    if (open) return;
    for (const [i, way] of [[0, -1], [last, 1]] as const) {
      const p = points[i], q = points[i + (i === 0 ? 1 : -1)], r = radii[i] ?? radii[0] ?? 0.01;
      if (!p || !q) continue;
      const m = basisFrom(sub(p, q), z), o = this.vertex(p[0] + m[1][0] * r * 0.5, p[1] + m[1][1] * r * 0.5, p[2] + m[1][2] * r * 0.5, m[1][0], m[1][1], m[1][2]);
      for (let j = 0; j < sides; j += 1) {
        const a = first + i * sides + j, b = first + i * sides + ((j + 1) % sides);
        if (way > 0) this.tri(o, a, b);
        else this.tri(o, b, a);
      }
    }
  }

  /** A bar whose bends are drawn as one curve through its points, `per` steps to each. */
  stem(points: readonly V3[], radii: readonly number[], sides: number, options: { readonly front?: V3; readonly flat?: number; readonly open?: boolean } = {}, steps = 3): void {
    const per = this.few(steps, 2), n = points.length - 1, line: V3[] = [], round: number[] = [];
    for (let i = 0; i < n; i += 1) {
      const b = points[i], c = points[i + 1];
      if (!b || !c) continue;
      const a = points[i - 1] ?? b, d = points[i + 2] ?? c, r = radii[i] ?? 0.01, u = radii[i + 1] ?? r;
      for (let k = 0; k < per; k += 1) {
        const t = k / per, w = t * t * (3 - 2 * t);
        line.push([0, 1, 2].map((m) => { const [p, q, s, v] = [a[m] ?? 0, b[m] ?? 0, c[m] ?? 0, d[m] ?? 0]; return 0.5 * (2 * q + (s - p) * t + (2 * p - 5 * q + 4 * s - v) * t * t + (3 * q - p - 3 * s + v) * t ** 3); }) as unknown as V3);
        round.push(r + (u - r) * w);
      }
    }
    line.push(points[n] ?? [0, 0, 0]);
    round.push(radii[n] ?? 0.01);
    this.bar(line, round, sides, options);
  }

  /** A small disc facing the front, a little domed. */
  turnFlat(r: number, sides: number, shade: number): void {
    const o = this.vertex(0, 0, r * 0.12, 0, 0, 1, shade);
    for (let j = 0; j < sides; j += 1) { const a = (2 * Math.PI * j) / sides; this.vertex(r * Math.sin(a), r * Math.cos(a), 0, 0.3 * Math.sin(a), 0.3 * Math.cos(a), 1, shade); }
    for (let j = 0; j < sides; j += 1) this.tri(o, o + 1 + ((j + 1) % sides), o + 1 + j);
  }

  /** A small cast plate for a pull or a keyhole on a front at `z`. */
  blotted(x: number, y: number, z: number, k = 1): void {
    const o = this.vertex(x, y, z + 0.003 * k, 0, 0, 1), n = 14, rim = Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n, r = k * (0.019 + 0.007 * Math.cos(2 * a) ** 2 + 0.004 * Math.cos(6 * a)); return this.vertex(x + 1.6 * r * Math.sin(a), y + r * Math.cos(a), z, 0.3 * Math.sin(a), 0.3 * Math.cos(a), 1); });
    for (let i = 0; i < n; i += 1) this.tri(o, rim[(i + 1) % n] ?? o, rim[i] ?? o);
  }

  /** An ellipsoid at `c` with radii `r` along the axes of `m`. */
  ball(c: V3, r: V3, sides: number, high: number, m: M3 = I3): void {
    const rows = this.few(high, this.fine < 0.22 ? 3 : 4);
    this.put(c, m, r, () => {
      this.turn(Array.from({ length: rows + 1 }, (_, i) => {
        const a = (Math.PI * i) / rows;
        return [Math.sin(a), -Math.cos(a)] as const;
      }), sides);
    });
  }

  /** A box between two corners, its edges cut by `cut`; `faces` leaves out those it names. */
  box(lo: V3, hi: V3, without = ''): void {
    const [x0, y0, z0] = lo, [x1, y1, z1] = hi;
    const face = (name: string, a: V3, b: V3, c: V3, d: V3, n: V3): void => {
      if (without.includes(name)) return;
      const [i, j, k, l] = [a, b, c, d].map((q) => this.vertex(q[0], q[1], q[2], n[0], n[1], n[2])) as [number, number, number, number];
      this.quad(i, j, k, l);
    };
    face('f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    face('b', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    face('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    face('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    face('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    face('d', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  }

  /** The skin of a solid field, `cell` a cell; `paint` names what a place on it is made of. */
  skin(field: Field, low: V3, high: V3, cell: number, { foci = [], steep = 1.4, paint }: { readonly foci?: readonly Focus[]; readonly steep?: number; readonly paint?: (x: number, y: number, z: number, n: V3) => Paint } = {}): void {
    const { position, normal, index } = net(field, { low, high }, cell, foci, steep, true);
    const first = this.count;
    for (let i = 0; i < position.length; i += 3) {
      const x = position[i] ?? 0, y = position[i + 1] ?? 0, z = position[i + 2] ?? 0, n: V3 = [normal[i] ?? 0, normal[i + 1] ?? 0, normal[i + 2] ?? 0];
      this.vertex(x, y, z, n[0], n[1], n[2], 1, paint ? this.paintOf(paint(x, y, z, n)) : this.at);
    }
    for (const i of index) this.idx.push(first + i);
  }

  /** The least and the greatest of what is built so far. */
  bounds(): { readonly min: V3; readonly max: V3 } {
    const min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    this.p.forEach((v, i) => {
      const k = i % 3;
      min[k] = Math.min(min[k] ?? v, v);
      max[k] = Math.max(max[k] ?? v, v);
    });
    return { min, max };
  }

  /** The work at its own size, its front to +Z, centred over its foot. `seed` tells its stains from its neighbour's. */
  shape(w: number, h: number, d: number, seed: number): FormShape {
    const { min, max } = this.bounds(), size = [w, h, d] as const, count = this.count;
    const s = size.map((v, k) => v / Math.max(1e-9, (max[k] ?? 0) - (min[k] ?? 0))) as [number, number, number];
    const o = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2] as const;
    const position = new Float32Array(3 * count), normal = new Float32Array(3 * count), colour = new Uint8Array(3 * count), finish = new Uint8Array(2 * count);
    for (let i = 0; i < count; i += 1) {
      let l = 0;
      for (let k = 0; k < 3; k += 1) {
        position[3 * i + k] = ((this.p[3 * i + k] ?? 0) - (o[k] ?? 0)) * (s[k] ?? 1);
        const n = (this.n[3 * i + k] ?? 0) / (s[k] ?? 1);
        normal[3 * i + k] = n;
        l += n * n;
      }
      l = Math.sqrt(l) || 1;
      for (let k = 0; k < 3; k += 1) {
        const n = (normal[3 * i + k] ?? 0) / l;
        // Rounded, so that every engine's last digit gives the same bytes.
        normal[3 * i + k] = Math.round(n * 16384) / 16384 + 0;
      }
    }
    const index = Uint32Array.from(this.idx);
    const dark = incidentSky({ mesh: { position, normal, index } } as Parameters<typeof incidentSky>[0], 12, 88);
    // Stains keep their size on a small work, as patina does, but never finer than its own parts.
    const f = 6 / Math.cbrt(w * h * d) ** 0.6;
    for (let i = 0; i < count; i += 1) {
      const m = this.paints[this.made[i] ?? 0];
      if (!m) continue;
      const kept = clamp(dark[i] ?? 0, 0, 1), light = (this.shade[i] ?? 1) * (0.16 + 0.84 * (1 - kept) ** 1.5);
      const [r, g, b, rough, metal] = aged(m, position, normal, i, kept, f, seed);
      [r, g, b].forEach((v, k) => { colour[3 * i + k] = Math.round(255 * Math.sqrt(clamp(v * light, 0, 1))); });
      finish[2 * i] = Math.round(255 * clamp(rough + 0.12 * kept, 0.05, 1));
      finish[2 * i + 1] = Math.round(255 * clamp(metal, 0, 1));
    }
    return { position, normal, colour, finish, index: count <= 65535 ? Uint16Array.from(index) : index };
  }
}

/** A place's colour, roughness and metalness after the years: `kept` is how much light its hollow keeps out. */
function aged({ rgb, under, paint }: Mixed, p: Float32Array, n: Float32Array, i: number, kept: number, f: number, seed: number): readonly [number, number, number, number, number] {
  const x = p[3 * i] ?? 0, y = p[3 * i + 1] ?? 0, z = p[3 * i + 2] ?? 0, up = n[3 * i + 1] ?? 0;
  const s = (seed % 997) * 0.37;
  const cloud = 0.62 * noise(x * f + s, y * f * 0.8, z * f - s) + 0.38 * noise(x * f * 2.7 - s, y * f * 2.7, z * f * 2.7 + s);
  let t = 0, bright = 1, { rough, metal } = paint;
  switch (paint.age) {
    case 'stone': t = clamp(0.1 + 0.42 * kept + 0.5 * cloud + 0.08 * up, 0, 0.75); bright = 1 + 0.06 * cloud; rough += 0.06 * cloud; break;
    case 'bronze': t = clamp(0.06 + 0.85 * kept + 0.7 * cloud, 0, 0.92); rough += 0.14 * t; metal -= 0.4 * t; break;
    case 'gilt': t = clamp(1.25 * (cloud - 0.34) + 0.55 * kept, 0, 0.85); rough += 0.24 * t; metal -= 0.5 * t; break;
    case 'wood': t = clamp(0.16 + 0.5 * kept + 0.36 * cloud + 0.18 * noise(x * f * 9 + s, y * f * 0.7, z * f * 9), 0, 0.8); break;
    case 'clay': t = clamp(0.08 + 0.35 * kept + 0.55 * cloud, 0, 0.7); bright = 1 + 0.08 * cloud; break;
    case 'glaze': t = clamp(0.5 * kept + 0.25 * cloud, 0, 0.6); break;
    case 'paint': t = clamp(1.5 * (cloud - 0.42) + 0.3 * kept, 0, 0.9); rough += 0.1 * t; break;
    case 'steel': t = clamp(0.5 * kept + 0.3 * cloud, 0, 0.6); rough += 0.14 * t; break;
    case 'cloth': t = clamp(0.4 * kept + 0.2 * cloud, 0, 0.6); break;
    case 'plain': break;
  }
  return [mix(rgb[0], under[0], t) * bright, mix(rgb[1], under[1], t) * bright, mix(rgb[2], under[2], t) * bright, rough, metal];
}
