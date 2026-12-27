/**
 * Drawing on a curved wall: strokes, leaves, blots and people laid a hair above it as pieces of their own, so that a painted pot or a woven cloth keeps crisp
 * edges at arm's length. A wall gives the place at `(u, v)`; strokes are measured in the wall's own upright unit. Worker-safe.
 */
import { noise } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint, V2 } from './cast.js';

export interface Wall {
  /** The place at a share `u` of the way round and `v` of the way up, `lift` off the wall. */
  readonly at: (u: number, v: number, lift: number) => V3;
  /** How long one whole `u` is there, in units of one whole `v`. */
  readonly round: (v: number) => number;
}

export class Brush {
  /** How far a coat stands off the one below. */
  private coat = 1;
  constructor(readonly cast: Cast, readonly wall: Wall, readonly lift = 0.0022) {}

  /** What follows is laid over what came before. */
  over(): this { this.coat += 0.6; return this; }
  /** The first coat again, for a place that has none. */
  bare(): this { this.coat = 1; return this; }

  private mark(u: number, v: number): number {
    const e = 0.004, l = this.lift * this.coat, o = this.wall.at(u, v, l), a = this.wall.at(u + e, v, l), b = this.wall.at(u, v + e, l), ax = a[0] - o[0], ay = a[1] - o[1], az = a[2] - o[2], bx = b[0] - o[0], by = b[1] - o[1], bz = b[2] - o[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    // Where a wall holds a place at its edge it has no slope to read: such a wall is flat and faces the front.
    return Math.hypot(nx, ny, nz) < 1e-13 ? this.cast.vertex(o[0], o[1], o[2], 0, 0, 1) : this.cast.vertex(o[0], o[1], o[2], nx, ny, nz);
  }

  /** A stroke along places `(u, v)`, `w` wide at each, in a paint of its own. */
  stroke(paint: Paint, line: readonly V2[], w: readonly number[] | number): this {
    const pts = line.map(([u, v]): V2 => [u, v]), n = pts.length;
    if (n < 2) return this;
    this.cast.as(paint, () => {
      let last: readonly [number, number] | null = null;
      pts.forEach(([u, v], i) => {
        const k = this.wall.round(v), a = pts[Math.max(0, i - 1)] ?? [u, v], b = pts[Math.min(n - 1, i + 1)] ?? [u, v], dx = (b[0] - a[0]) * k, dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, half = (typeof w === 'number' ? w : (w[i] ?? 0.01)) / 2, ox = (-dy / l) * half, oy = (dx / l) * half;
        const now = [this.mark(u - ox / k, v - oy), this.mark(u + ox / k, v + oy)] as const;
        if (last) this.cast.quad(last[0], now[0], now[1], last[1]);
        last = now;
      });
    });
    return this;
  }
  /** A stroke along a curve through a few places. */
  curve(paint: Paint, line: readonly V2[], w: readonly [number, number, number] | number, per = 4): this {
    if (this.cast.fine < 0.25) per = Math.max(2, Math.round(per * this.cast.fine * 4));
    const out: V2[] = [], n = line.length - 1, wide: number[] = [];
    for (let i = 0; i < n * per + 1; i += 1) {
      const s = i / per, k = Math.min(n - 1, Math.floor(s)), t = s - k, b = line[k] ?? [0, 0], c = line[k + 1] ?? b, a = line[k - 1] ?? b, d = line[k + 2] ?? c, f = (e: 0 | 1): number => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3);
      out.push([f(0), f(1)]);
      const q = i / (n * per);
      wide.push(typeof w === 'number' ? w : q < 0.5 ? w[0] + (w[1] - w[0]) * q * 2 : w[1] + (w[2] - w[1]) * (2 * q - 1));
    }
    return this.stroke(paint, out, wide);
  }
  /** A patch about `(u, v)`: `edge` gives its reach by the turn's angle. */
  blot(paint: Paint, u: number, v: number, edge: (a: number) => number, n = 12): this {
    this.cast.as(paint, () => {
      if (this.cast.fine < 0.25) n = Math.max(5, Math.round(n * this.cast.fine * 4));
      const k = this.wall.round(v), o = this.mark(u, v), rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, r = edge(a); return this.mark(u + (r * Math.sin(a)) / k, v + r * Math.cos(a)); });
      for (let i = 0; i < n; i += 1) { const p = rim[i] ?? o, q = rim[(i + 1) % n] ?? o; this.cast.tri(o, q, p); }
    });
    return this;
  }
  /** A band right round between two heights. */
  ring(paint: Paint, v0: number, v1: number, cols = 40, rows = 2): this {
    this.cast.as(paint, () => {
      const at = Array.from({ length: rows }, (_, i) => Array.from({ length: cols + 1 }, (_j, j) => this.mark(j / cols, v0 + ((v1 - v0) * i) / (rows - 1))));
      for (let i = 0; i + 1 < rows; i += 1) for (let j = 0; j < cols; j += 1) this.cast.quad(at[i]?.[j] ?? 0, at[i]?.[j + 1] ?? 0, at[i + 1]?.[j + 1] ?? 0, at[i + 1]?.[j] ?? 0);
    });
    return this;
  }
  /** A field between four sides. */
  field(paint: Paint, u0: number, u1: number, v0: number, v1: number, cols = 8, rows = 4): this {
    this.cast.as(paint, () => {
      const at = Array.from({ length: rows }, (_, i) => Array.from({ length: cols + 1 }, (_j, j) => this.mark(u0 + ((u1 - u0) * j) / cols, v0 + ((v1 - v0) * i) / (rows - 1))));
      for (let i = 0; i + 1 < rows; i += 1) for (let j = 0; j < cols; j += 1) this.cast.quad(at[i]?.[j] ?? 0, at[i]?.[j + 1] ?? 0, at[i + 1]?.[j + 1] ?? 0, at[i + 1]?.[j] ?? 0);
    });
    return this;
  }
  /** A leaf from `(u, v)` toward the angle `a`. */
  leaf(paint: Paint, u: number, v: number, a: number, long: number, wide: number, bend = 0): this {
    const k = this.wall.round(v), at = (t: number): V2 => { const b = a + bend * t; return [u + (long * t * Math.sin(b)) / k, v + long * t * Math.cos(b)]; };
    return this.stroke(paint, [0, 0.25, 0.5, 0.75, 1].map(at), [0.12, 0.8, 1, 0.66, 0.05].map((q) => q * wide));
  }
  /** Keys, tongues, waves, dots, zigzags and leaves in a row round the wall. */
  row(paint: Paint, kind: 'key' | 'tongue' | 'wave' | 'dot' | 'zigzag' | 'leaf' | 'lappet' | 'check', v0: number, v1: number, n: number): this {
    const h = v1 - v0, k = this.wall.round((v0 + v1) / 2), step = 1 / n;
    for (let i = 0; i < n; i += 1) {
      const u = i * step, at = (x: number, y: number): V2 => [u + x * step, v0 + y * h];
      switch (kind) {
        case 'key': this.stroke(paint, [at(0, 0.1), at(0, 0.9), at(0.72, 0.9), at(0.72, 0.36), at(0.36, 0.36)], h * 0.17); this.stroke(paint, [at(0, 0.1), at(1, 0.1)], h * 0.17); break;
        case 'tongue': this.stroke(paint, [at(0.5, 0), at(0.5, 0.6), at(0.5, 1)], [0.62 * step * k, 0.56 * step * k, 0.1 * step * k]); break;
        case 'lappet': this.stroke(paint, [at(0.1, 0), at(0.12, 0.6), at(0.5, 0.96), at(0.88, 0.6), at(0.9, 0)], h * 0.09); this.leaf(paint, u + 0.5 * step, v0 + 0.1 * h, 0, h * 0.6, h * 0.22); break;
        case 'wave': this.curve(paint, [at(0, 0.2), at(0.3, 0.75), at(0.62, 0.7), at(0.55, 0.35)], [h * 0.1, h * 0.2, h * 0.06], 3); break;
        case 'dot': this.blot(paint, u + 0.5 * step, (v0 + v1) / 2, () => h * 0.42, 7); break;
        case 'zigzag': this.stroke(paint, [at(0, 0), at(0.5, 1), at(1, 0)], h * 0.22); break;
        case 'leaf': this.leaf(paint, u, (v0 + v1) / 2, 0.9, h * 0.62, h * 0.3); this.leaf(paint, u + 0.5 * step, (v0 + v1) / 2, 2.2, h * 0.62, h * 0.3); break;
        case 'check': this.field(paint, u, u + step / 2, v0, (v0 + v1) / 2, 1, 2); this.field(paint, u + step / 2, u + step, (v0 + v1) / 2, v1, 1, 2); break;
      }
    }
    return this;
  }
  /** A flower with its stalk and two leaves. */
  flower(petal: Paint, heart: Paint, green: Paint, u: number, v: number, r: number, turn: number, petals = 5): this {
    const k = this.wall.round(v), foot = 2.6 * r;
    this.curve(green, [[u, v], [u + (0.35 * r * Math.sin(turn)) / k, v - foot * 0.5], [u + (r * Math.sin(turn)) / k, v - foot]], [0.12 * r, 0.14 * r, 0.08 * r], 3);
    this.leaf(green, u + (0.4 * r * Math.sin(turn)) / k, v - foot * 0.55, 1.2 + 0.4 * turn, 1.2 * r, 0.42 * r, 0.5).leaf(green, u + (0.5 * r * Math.sin(turn)) / k, v - foot * 0.7, -1.2 + 0.4 * turn, 1.1 * r, 0.4 * r, -0.5);
    // Broad lobes with scalloped ends. Each flower turns on the stem, with a slightly uneven outer edge.
    this.over().blot(petal, u, v, (a) => r * (0.43 + 0.41 * Math.sqrt(Math.abs(Math.sin((petals * a + turn) * 0.5))) + 0.042 * Math.cos(3 * a + u * 19)), petals * 5);
    this.over().blot(heart, u, v, () => r * 0.23, 7);
    this.coat -= 1.2;
    return this;
  }

  /** A person of the porcelain painters: a wide-sleeved robe or a coat over a skirt, dark hair in a knot or a broad hat, a fan, a branch or a parasol; feet at `(u, v)`, `h` high. */
  courtier(skin: Paint, line: Paint, u: number, v: number, h: number, pose: number, robe: Paint, sash: Paint): this {
    const k = this.wall.round(v + h / 2), s = pose % 2 === 0 ? 1 : -1, at = (x: number, y: number): V2 => [u + (s * x * h) / k, v + y * h], w = (...r: number[]): number[] => r.map((q) => q * h);
    this.stroke(line, [at(-0.05, 0.015), at(0.1, 0.015)], w(0.04, 0.03));
    if (pose % 3 === 0) this.stroke(sash, [at(0.03, 0.03), at(0.01, 0.3), at(0, 0.5)], w(0.4, 0.3, 0.2)).stroke(robe, [at(0, 0.3), at(0, 0.5), at(0, 0.7), at(0.01, 0.8)], w(0.36, 0.22, 0.23, 0.1));
    else this.stroke(robe, [at(0.03, 0.03), at(0.0, 0.3), at(-0.01, 0.55), at(0.0, 0.7), at(0.01, 0.8)], w(0.36, 0.28, 0.21, 0.23, 0.1)).over().stroke(sash, [at(-0.1, 0.52), at(0.1, 0.5)], w(0.045, 0.045)).stroke(sash, [at(0.05, 0.5), at(0.07, 0.28)], w(0.035, 0.03));
    this.over().stroke(robe, [at(0.05, 0.73), at(0.17, 0.6), at(0.27, 0.62)], w(0.09, 0.13, 0.17)).stroke(robe, [at(-0.04, 0.73), at(-0.14, 0.58), at(-0.08, 0.45)], w(0.09, 0.12, 0.15)).blot(skin, at(0.32, 0.64)[0], at(0.32, 0.64)[1], () => 0.028 * h, 7);
    this.blot(skin, at(0.03, 0.89)[0], at(0.03, 0.89)[1], () => 0.068 * h, 12).over();
    if (pose % 4 === 1) this.stroke(sash, [at(-0.16, 0.92), at(0.02, 0.99), at(0.2, 0.92)], w(0.02, 0.09, 0.02));
    else this.stroke(line, [at(0.07, 0.95), at(-0.01, 0.95), at(-0.045, 0.87)], w(0.03, 0.065, 0.05)).blot(line, at(-0.03, 1.0)[0], at(-0.03, 1.0)[1], () => 0.035 * h, 8);
    if (pose % 4 === 0) this.stroke(line, [at(0.33, 0.55), at(0.33, 1.02)], w(0.014, 0.014)).stroke(sash, [at(0.1, 1.0), at(0.33, 1.14), at(0.56, 1.0)], w(0.03, 0.14, 0.03));
    else if (pose % 4 === 2) this.stroke(line, [at(0.32, 0.62), at(0.36, 0.74)], w(0.012, 0.012)).blot(sash, at(0.37, 0.8)[0], at(0.37, 0.8)[1], () => 0.075 * h, 10);
    this.coat = 1;
    return this;
  }

  /** A person drawn flat, feet at `(u, v)` and `h` high; `pose` picks the stance, `line` draws what an engraved line parts. */
  person(paint: Paint, line: Paint, u: number, v: number, h: number, pose: number, robe?: Paint): this {
    const k = this.wall.round(v + h / 2), s = pose % 2 === 0 ? 1 : -1, at = (x: number, y: number): V2 => [u + (s * x * h) / k, v + y * h], w = (...r: number[]): number[] => r.map((q) => q * h);
    const kind = pose % 5, long = kind === 1 || kind === 3;
    if (kind === 4) this.blot(line, at(-0.2, 0.56)[0], at(-0.2, 0.56)[1], () => 0.17 * h, 14);
    if (long) this.stroke(robe ?? paint, [at(0.02, 0.02), at(0.0, 0.3), at(0.0, 0.55), at(0.0, 0.7), at(0.01, 0.81)], w(0.34, 0.27, 0.17, 0.2, 0.09));
    else {
      const far = 0.14 + 0.05 * (pose % 3);
      this.stroke(paint, [at(-0.02, 0.54), at(-0.1, 0.3), at(-far - 0.06, 0.03)], w(0.13, 0.085, 0.045)).stroke(paint, [at(-far - 0.07, 0.022), at(-far + 0.05, 0.016)], w(0.05, 0.02));
      this.stroke(paint, [at(0.02, 0.54), at(0.15, 0.31), at(far, 0.03)], w(0.13, 0.085, 0.045)).stroke(paint, [at(far - 0.02, 0.022), at(far + 0.1, 0.016)], w(0.05, 0.02));
      this.stroke(paint, [at(0, 0.5), at(0.0, 0.62), at(0.01, 0.74), at(0.02, 0.82)], w(0.13, 0.12, 0.2, 0.09));
      if (robe) this.over().stroke(robe, [at(0.02, 0.38), at(0.0, 0.52), at(0, 0.62)], w(0.27, 0.17, 0.13));
    }
    // The head in profile: skull, face, hair or helmet, beard.
    this.blot(paint, at(0.035, 0.905)[0], at(0.035, 0.905)[1], (a) => h * (0.062 + 0.02 * Math.max(0, Math.sin(s * a) * 1.0) * (Math.abs(Math.cos(a)) < 0.45 ? 1 : 0.2)), 12);
    if (kind === 0 || kind === 4) this.stroke(paint, [at(-0.12, 0.86), at(-0.07, 1.0), at(0.03, 1.03), at(0.13, 0.99)], w(0.05, 0.075, 0.075, 0.03));
    else this.stroke(robe ?? paint, [at(0.06, 0.96), at(-0.03, 0.95), at(-0.06, 0.87)], w(0.03, 0.06, 0.05));
    // Arms, and what they hold.
    if (kind === 2) this.stroke(paint, [at(0.05, 0.77), at(0.2, 0.82), at(0.26, 0.98)], w(0.06, 0.045, 0.035)).stroke(paint, [at(-0.03, 0.77), at(-0.19, 0.7), at(-0.27, 0.6)], w(0.06, 0.045, 0.035));
    else this.stroke(paint, [at(0.05, 0.77), at(0.17, 0.66), at(0.29, 0.72)], w(0.06, 0.045, 0.035)).stroke(paint, [at(-0.03, 0.77), at(-0.12, 0.63), at(-0.05, 0.52)], w(0.06, 0.045, 0.035));
    if (kind === 0 || kind === 4 || kind === 3) this.stroke(paint, [at(0.29, 0.02), at(0.29, 0.55), at(0.29, 1.12)], w(0.016, 0.018, 0.03));
    if (kind === 4) this.over().blot(paint, at(-0.2, 0.56)[0], at(-0.2, 0.56)[1], (a) => 0.06 * h * (1 + 0.5 * Math.cos(3 * a)), 12);
    // Engraved lines: folds of the robe, the belt.
    this.over();
    if (long) for (const x of [-0.07, 0.0, 0.07]) this.stroke(line, [at(x * 1.5, 0.04), at(x, 0.3), at(x * 0.5, 0.56)], w(0.012, 0.012, 0.01));
    else this.stroke(line, [at(-0.07, 0.565), at(0.07, 0.565)], w(0.016, 0.016)).stroke(line, [at(-0.05, 0.7), at(0.0, 0.67), at(0.06, 0.7)], w(0.01, 0.012, 0.01));
    this.blot(line, at(0.06, 0.915)[0], at(0.06, 0.915)[1], () => 0.011 * h, 5);
    this.coat = 1;
    return this;
  }
}

/** A flat wall `w` by `h` standing on `y`, facing the front at `z`: `u` runs 0 to 1 across it. */
export const flat = (w: number, h: number, y: number, z: number, bulge: (u: number, v: number) => number = () => 0): Wall => ({ at: (u, v, lift) => [(u - 0.5) * w, y + v * h, z + bulge(u, v) + lift], round: () => w / h });

/** Leaves on a running stem between two heights. */
export function vine(b: Brush, stem: Paint, leaf: Paint, v0: number, v1: number, turns: number, seed: number, bloom?: Paint): void {
  // Never wider than its own share of the wall, so that a narrow field keeps its leaves.
  const mid = (v0 + v1) / 2, wide = b.wall.round((v0 + v1) / 2) / turns, h = Math.min((v1 - v0) / 2, wide * 0.62), n = turns * 8, y = (t: number): number => mid + h * 0.55 * Math.sin(t * 2 * Math.PI * turns);
  b.stroke(stem, Array.from({ length: n + 1 }, (_, i): V2 => [i / n, y(i / n)]), h * 0.09);
  for (let i = 0; i < turns * 2; i += 1) {
    const u = (i + 0.5) / (turns * 2), up = i % 2 === 0 ? -1 : 1, c: V2 = [u, y(u) - up * h * -0.1];
    b.curve(stem, [[u - 0.2 / turns, y(u - 0.2 / turns)], [u - 0.02 / turns, c[1] + up * h * 0.62], [u + 0.13 / turns, c[1] + up * h * 0.3], [u + 0.02 / turns, c[1] + up * h * 0.08]], h * 0.07, 3);
    for (const [du, dv, a] of [[-0.16, 0.45, -0.9], [-0.02, 0.86, 0.2], [0.17, 0.66, 1.2], [0.2, 0.2, 2.3], [-0.2, 0.1, -2]] as const) b.leaf(leaf, u + du / turns, mid + up * dv * h * 0.8, a * up + (up < 0 ? Math.PI : 0) + 0.3 * noise(i + seed, du * 9), h * 0.36, h * 0.16, 0.4);
    if (bloom) b.over().blot(bloom, u + 0.02 / turns, c[1] + up * h * 0.3, (a) => h * (0.24 + 0.07 * Math.cos(6 * a)), 18);
  }
}
