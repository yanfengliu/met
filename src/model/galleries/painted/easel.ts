/**
 * An easel of 128 × 128 cells, for the works whose records come without a picture that is free to sample (./read.ts): paint is laid on it by plain
 * arithmetic, so a page's helper draws it (src/viewer/help.ts) and a test in Node can look at it. Places are measured in the picture's own height, x from its
 * left edge and y down from its top; `a` is its width in the same measure. Colours are sRGB, 0 to 1, mixed as a painter mixes them.
 */
import { SAMPLE_SIDE } from '../samples-decode.js';

export type Rgb = readonly [number, number, number];
export type V2 = readonly [number, number];
export const SIDE = SAMPLE_SIDE;

export const rgb = (hex: string): Rgb => {
  const v = Number.parseInt(hex.slice(1), 16);
  return [(v >>> 16) / 255, ((v >>> 8) & 255) / 255, (v & 255) / 255];
};
export const mixed = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const times = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
export const held = (v: number, low = 0, high = 1): number => (v < low ? low : v > high ? high : v);
export const eased = (a: number, b: number, v: number): number => {
  const t = held((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** A round or tapering bar between two places, or a ball: what a sitter, a pot or a carved figure is modelled of. */
export interface Mass {
  readonly a: V2;
  readonly b?: V2;
  readonly ra: number;
  readonly rb?: number;
  /** How far it stands out of the picture. */
  readonly z?: number;
  /** How round it is toward the eye: 1 as round as it is wide. */
  readonly round?: number;
  readonly colour: Rgb;
  /** Folds: how many across, how deep, and how they slant. */
  readonly folds?: readonly [count: number, deep: number, slant?: number];
  readonly shine?: number;
  /** Nothing of it shows below this height: the hem of a skirt. */
  readonly hem?: number;
}

/** Where the light comes from and what the shade turns to. */
export interface Lamp {
  readonly from: readonly [number, number, number];
  readonly shade: Rgb;
  readonly warm: Rgb;
}
export const STUDIO: Lamp = { from: [-0.5, -0.55, 0.67], shade: [0.3, 0.25, 0.24], warm: [1.12, 1.06, 0.96] };
export const DAY: Lamp = { from: [-0.45, -0.7, 0.55], shade: [0.42, 0.45, 0.58], warm: [1.12, 1.07, 0.96] };

const GROUND: Rgb = [0.5, 0.47, 0.4];
const TILE = 64;
/** Smooth random numbers on a small tile, −1 to 1, for skies, stone and stains. */
const cloud = ((): Float32Array => {
  const tile = new Float32Array(TILE * TILE);
  let s = 9173;
  const next = (): number => {
    s = Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223 | 0;
    return ((s >>> 8) & 65535) / 32767.5 - 1;
  };
  for (const [step, high] of [[16, 0.5], [8, 0.27], [4, 0.15], [2, 0.08]] as const) {
    const n = TILE / step, grid = Array.from({ length: n * n }, next);
    for (let y = 0; y < TILE; y += 1) {
      for (let x = 0; x < TILE; x += 1) {
        const u = Math.floor(x / step), v = Math.floor(y / step), f = eased(0, 1, x / step - u), g = eased(0, 1, y / step - v);
        const at = (i: number, j: number): number => grid[(j % n) * n + (i % n)] ?? 0;
        tile[y * TILE + x] = (tile[y * TILE + x] ?? 0) + high * ((at(u, v) * (1 - f) + at(u + 1, v) * f) * (1 - g) + (at(u, v + 1) * (1 - f) + at(u + 1, v + 1) * f) * g);
      }
    }
  }
  return tile;
})();
/** The tile at a place, `f` tiles to a picture's height. */
export function drift(x: number, y: number, f: number): number {
  const u = x * f * TILE, v = y * f * TILE, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, m = TILE - 1;
  const at = (p: number, q: number): number => cloud[(q & m) * TILE + (p & m)] ?? 0;
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
}

export class Easel {
  readonly px = new Float32Array(SIDE * SIDE * 3);
  private s: number;
  /** A cell's width and height, and how soft an edge is. */
  private readonly sx: number;
  private readonly sy = 1 / SIDE;
  readonly soft: number;

  constructor(readonly a: number, seed: number) {
    this.sx = a / SIDE;
    this.soft = 0.75 * Math.max(this.sx, this.sy);
    this.s = (seed * 7919 + 104729) | 0;
    // A ground coat, so that nothing is left bare.
    for (let i = 0; i < this.px.length; i += 3) this.px.set(GROUND, i);
  }

  /** The next random number, 0 to 1. */
  r(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** About `v`, give or take `by`. */
  near(v: number, by: number): number {
    return v + (2 * this.r() - 1) * by;
  }
  of<T>(list: readonly T[]): T {
    return list[Math.min(list.length - 1, Math.floor(this.r() * list.length))] as T;
  }
  /** The colour a little lighter or darker, warmer or cooler. */
  about(c: Rgb, by = 0.06): Rgb {
    const l = this.near(0, by), w = this.near(0, by * 0.5);
    return [c[0] + l + w, c[1] + l, c[2] + l - w];
  }

  /** Every cell anew. */
  ground(at: (x: number, y: number) => Rgb): this {
    for (let j = 0, i = 0; j < SIDE; j += 1) {
      for (let k = 0; k < SIDE; k += 1, i += 3) this.px.set(at((k + 0.5) * this.sx, (j + 0.5) * this.sy), i);
    }
    return this;
  }
  /** One colour above, another below, clouds of `stir` between. */
  wash(top: Rgb, foot: Rgb, stir = 0.04, f = 0.9, y0 = 0, y1 = 1): this {
    const o = this.r();
    return this.lay(0, y0, this.a, y1, () => 1, (x, y) => {
      const d = drift(x + o, y + o * 3, f), c = mixed(top, foot, held((y - y0) / (y1 - y0) + d * 0.18));
      return [c[0] + d * stir, c[1] + d * stir, c[2] + d * stir];
    });
  }

  /** Lays paint in a box: how much of each cell it covers, and its colour there. */
  lay(x0: number, y0: number, x1: number, y1: number, cover: (x: number, y: number) => number, colour: Rgb | ((x: number, y: number) => Rgb), alpha = 1): this {
    const { sx, sy, px } = this, plain = typeof colour === 'function' ? null : colour;
    const k0 = Math.max(0, Math.floor(x0 / sx)), k1 = Math.min(SIDE - 1, Math.floor(x1 / sx)), j0 = Math.max(0, Math.floor(y0 / sy)), j1 = Math.min(SIDE - 1, Math.floor(y1 / sy));
    for (let j = j0; j <= j1; j += 1) {
      const y = (j + 0.5) * sy;
      for (let k = k0; k <= k1; k += 1) {
        const x = (k + 0.5) * sx, w = cover(x, y) * alpha;
        if (w <= 0.004) continue;
        const c = plain ?? (colour as (x: number, y: number) => Rgb)(x, y), i = 3 * (j * SIDE + k), v = w > 1 ? 1 : w;
        px[i] = (px[i] ?? 0) + (c[0] - (px[i] ?? 0)) * v;
        px[i + 1] = (px[i + 1] ?? 0) + (c[1] - (px[i + 1] ?? 0)) * v;
        px[i + 2] = (px[i + 2] ?? 0) + (c[2] - (px[i + 2] ?? 0)) * v;
      }
    }
    return this;
  }

  /** The colour on the easel at a place. */
  seen(x: number, y: number): Rgb {
    const k = held(Math.floor(x / this.sx), 0, SIDE - 1), j = held(Math.floor(y / this.sy), 0, SIDE - 1), i = 3 * (j * SIDE + k);
    return [this.px[i] ?? 0, this.px[i + 1] ?? 0, this.px[i + 2] ?? 0];
  }

  /** One stroke, `long` and `wide`, its way `turn` from level (down to the right). */
  dab(x: number, y: number, turn: number, long: number, wide: number, colour: Rgb, alpha = 1): this {
    const c = Math.cos(turn), s = Math.sin(turn), half = Math.max(long / 2, 0.001), w = Math.max(wide / 2, this.soft * 0.6), out = half + w + this.soft;
    return this.lay(x - out, y - out, x + out, y + out, (u, v) => {
      const dx = u - x, dy = v - y, along = Math.abs(dx * c + dy * s) - half + w, off = Math.abs(dy * c - dx * s);
      const d = Math.sqrt((along > 0 ? along : 0) ** 2 + off * off) - w;
      return held(0.5 - d / (1.4 * this.soft));
    }, colour, alpha);
  }

  oval(x: number, y: number, rx: number, ry: number, colour: Rgb | ((x: number, y: number) => Rgb), alpha = 1, turn = 0, soft = 0): this {
    const c = Math.cos(turn), s = Math.sin(turn), out = Math.max(rx, ry) * (1 + soft) + this.soft, r = Math.min(rx, ry);
    return this.lay(x - out, y - out, x + out, y + out, (u, v) => {
      const dx = u - x, dy = v - y, p = (dx * c + dy * s) / rx, q = (dy * c - dx * s) / ry, d = (Math.sqrt(p * p + q * q) - 1) * r;
      return held(0.5 - d / (1.4 * this.soft + soft * r));
    }, colour, alpha);
  }

  /** A line through points, `width` wide, or from one width to another. */
  line(points: readonly V2[], width: number | readonly [number, number], colour: Rgb, alpha = 1): this {
    const [w0, w1] = typeof width === 'number' ? [width, width] : width, n = points.length - 1;
    for (let i = 0; i < n; i += 1) {
      const p = points[i] ?? [0, 0], q = points[i + 1] ?? p, r0 = Math.max(this.soft * 0.55, (w0 + ((w1 - w0) * i) / n) / 2), r1 = Math.max(this.soft * 0.55, (w0 + ((w1 - w0) * (i + 1)) / n) / 2);
      const dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy || 1e-9, out = Math.max(r0, r1) + this.soft;
      this.lay(Math.min(p[0], q[0]) - out, Math.min(p[1], q[1]) - out, Math.max(p[0], q[0]) + out, Math.max(p[1], q[1]) + out, (u, v) => {
        const t = held(((u - p[0]) * dx + (v - p[1]) * dy) / l), ex = u - p[0] - dx * t, ey = v - p[1] - dy * t;
        return held(0.5 - (Math.sqrt(ex * ex + ey * ey) - r0 - (r1 - r0) * t) / (1.4 * this.soft));
      }, colour, alpha);
    }
    return this;
  }

  /** A shape by its corners, filled even and odd; `colour` may change from place to place. */
  shape(points: readonly V2[], colour: Rgb | ((x: number, y: number) => Rgb), alpha = 1): this {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), n = points.length, e = 1.4 * this.soft;
    const flat = points.flat();
    return this.lay(Math.min(...xs) - e, Math.min(...ys) - e, Math.max(...xs) + e, Math.max(...ys) + e, (u, v) => {
      let inside = false, least = 1e9;
      for (let i = 0, j = n - 1; i < n; j = i, i += 1) {
        const ax = flat[2 * i] ?? 0, ay = flat[2 * i + 1] ?? 0, bx = flat[2 * j] ?? 0, by = flat[2 * j + 1] ?? 0, dx = bx - ax, dy = by - ay;
        if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) inside = !inside;
        const t = held(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1e-9)), ex = u - ax - dx * t, ey = v - ay - dy * t, d = ex * ex + ey * ey;
        if (d < least) least = d;
      }
      const d = Math.sqrt(least);
      return held(0.5 + (inside ? d : -d) / e);
    }, colour, alpha);
  }

  /** Strokes thrown over a place that `where` gives, or nothing where it gives none. */
  dabs(n: number, where: () => V2 | null, colour: (x: number, y: number) => Rgb, long: number, wide: number, way: number | ((x: number, y: number) => number), alpha = 0.85): this {
    for (let i = 0; i < n; i += 1) {
      const p = where();
      if (p === null) continue;
      this.dab(p[0], p[1], (typeof way === 'number' ? way : way(p[0], p[1])) + this.near(0, 0.25), long * (0.6 + 0.8 * this.r()), wide * (0.7 + 0.6 * this.r()), colour(p[0], p[1]), alpha);
    }
    return this;
  }
  /** A place anywhere in a box. */
  in(x0: number, y0: number, x1: number, y1: number): () => V2 {
    return () => [x0 + (x1 - x0) * this.r(), y0 + (y1 - y0) * this.r()];
  }

  /** Goes over the whole picture with a brush that takes up its own colours: `n` strokes along the forms, `by` how far their tones stray. */
  brush(n: number, long: number, wide: number, by = 0.03, alpha = 0.7): this {
    const e = 2 / SIDE;
    const tone = (x: number, y: number): number => {
      const c = this.seen(x, y);
      return 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2];
    };
    for (let i = 0; i < n; i += 1) {
      const x = this.a * this.r(), y = this.r(), gx = tone(x + e, y) - tone(x - e, y), gy = tone(x, y + e) - tone(x, y - e);
      const flat = Math.sqrt(gx * gx + gy * gy) < 0.02, way = flat ? this.near(-0.5, 0.7) : Math.atan2(gx, -gy);
      this.dab(x, y, way, long * (0.6 + 0.8 * this.r()) * (flat ? 1.4 : 0.8), wide * (0.7 + 0.6 * this.r()), this.about(this.seen(x, y), by), alpha);
    }
    return this;
  }

  /** What is modelled of masses, lit by one lamp. The nearest to the eye covers the others; `join` rounds the seams between them. */
  model(masses: readonly Mass[], lamp: Lamp = STUDIO, join = 0): this {
    const deep = this.deep(masses, join);
    if (!deep) return this;
    const { z, who, cover, box: [k0, j0, k1, j1] } = deep, { px, sx, sy } = this, l = Math.hypot(...lamp.from), f = lamp.from.map((v) => v / l) as [number, number, number];
    for (let j = j0; j <= j1; j += 1) {
      for (let k = k0; k <= k1; k += 1) {
        const i = j * SIDE + k, w = cover[i] ?? 0, m = masses[who[i] ?? 0];
        if (w <= 0.004 || !m) continue;
        const [lit, gleam] = this.lit(z, i, k, j, sx, sy, f);
        const s = held(lit), shine = (m.shine ?? 0) * gleam;
        for (let c = 0; c < 3; c += 1) {
          const own = m.colour[c] ?? 0, tone = own * ((lamp.shade[c] ?? 0.3) + ((lamp.warm[c] ?? 1) - (lamp.shade[c] ?? 0.3)) * s) + shine;
          px[3 * i + c] = (px[3 * i + c] ?? 0) + (tone - (px[3 * i + c] ?? 0)) * w;
        }
      }
    }
    return this;
  }

  /** How bright a place of a height map is, and how it gleams. */
  private lit(z: Float32Array, i: number, k: number, j: number, sx: number, sy: number, f: readonly [number, number, number]): readonly [number, number] {
    const here = z[i] ?? 0, read = (at: number, ok: boolean): number => (ok ? (z[at] ?? here) : here);
    const l = read(i - 1, k > 0), r = read(i + 1, k < SIDE - 1), u = read(i - SIDE, j > 0), d = read(i + SIDE, j < SIDE - 1);
    const most = 3 * Math.max(sx, sy), gx = held(r - l, -most, most) / (2 * sx), gy = held(d - u, -most, most) / (2 * sy), n = 1 / Math.sqrt(1 + gx * gx + gy * gy);
    const cos = (-gx * f[0] - gy * f[1] + f[2]) * n;
    // What lies lower than its neighbours is in their shade.
    const four = 4, far = (read(i - four, k >= four) + read(i + four, k < SIDE - four) + read(i - four * SIDE, j >= four) + read(i + four * SIDE, j < SIDE - four)) / 4;
    const hollow = held((far - here) / (5 * Math.max(sx, sy)), -0.25, 1);
    return [0.12 + 0.88 * held(cos) - 0.4 * hollow, held(cos) ** 18];
  }

  /** The masses' heights, whose each cell is, and how much of it is covered. */
  private deep(masses: readonly Mass[], join: number): { readonly z: Float32Array; readonly who: Uint8Array; readonly cover: Float32Array; readonly box: readonly [number, number, number, number] } | null {
    const { sx, sy } = this, z = new Float32Array(SIDE * SIDE).fill(-0.02), who = new Uint8Array(SIDE * SIDE), cover = new Float32Array(SIDE * SIDE), e = 1.2 * this.soft;
    let k0 = SIDE, j0 = SIDE, k1 = -1, j1 = -1;
    masses.forEach(({ a, b = a, ra, rb = ra, z: up = 0, round = 1, folds, hem = 9 }, at) => {
      const out = Math.max(ra, rb) + e, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1e-9, long = Math.sqrt(l);
      const kk0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - out) / sx)), kk1 = Math.min(SIDE - 1, Math.floor((Math.max(a[0], b[0]) + out) / sx));
      const jj0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - out) / sy)), jj1 = Math.min(SIDE - 1, Math.floor((Math.max(a[1], b[1]) + out) / sy));
      if (kk0 > kk1 || jj0 > jj1) return;
      k0 = Math.min(k0, kk0);
      k1 = Math.max(k1, kk1);
      j0 = Math.min(j0, jj0);
      j1 = Math.max(j1, jj1);
      for (let j = jj0; j <= jj1; j += 1) {
        const y = (j + 0.5) * sy - a[1];
        if (y + a[1] > hem) break;
        for (let k = kk0; k <= kk1; k += 1) {
          const x = (k + 0.5) * sx - a[0], t = held((x * dx + y * dy) / l), ex = x - dx * t, ey = y - dy * t, d = Math.sqrt(ex * ex + ey * ey), r = ra + (rb - ra) * t;
          const w = held(0.5 - (d - r) / (2 * e));
          if (w <= 0) continue;
          const i = j * SIDE + k, q = d >= r ? 0 : Math.sqrt(1 - (d / r) * (d / r));
          let h = up + round * r * q;
          if (folds) {
            const side = (x * dy - y * dx) / long / r, along = (t * long) / r;
            h += folds[1] * r * Math.sin(folds[0] * (Math.asin(held(side, -1, 1)) + (folds[2] ?? 0) * along)) * held(1.5 * q);
          }
          const before = z[i] ?? 0, had = cover[i] ?? 0;
          // The rim of a mass that lies on another leaves it alone: a cell is one's or the other's.
          if (w <= 0.5 && had >= w) continue;
          if (had < 0.02) {
            z[i] = h;
            who[i] = at;
          } else {
            const near = join > 0 && had > 0.5 ? held(1 - Math.abs(h - before) / join) : 0;
            z[i] = Math.max(h, before) + 0.25 * join * near * near;
            if (h > before) who[i] = at;
          }
          cover[i] = Math.max(cover[i] ?? 0, w);
        }
      }
    });
    return k1 < 0 ? null : { z, who, cover, box: [k0, j0, k1, j1] };
  }

  /** Masses carved in the ground itself: their heights are added to `into`, a height map of the whole picture. */
  carve(into: Float32Array, masses: readonly Mass[], join = 0.01): void {
    const deep = this.deep(masses, join);
    if (!deep) return;
    for (let i = 0; i < into.length; i += 1) {
      const w = deep.cover[i] ?? 0;
      if (w > 0) into[i] = Math.max(into[i] ?? 0, (into[i] ?? 0) * (1 - w) + Math.max(0, deep.z[i] ?? 0) * w);
    }
  }

  /** The whole picture as one carved face, `colour` its stone, `dirt` what lies in its hollows. */
  relief(z: Float32Array, colour: (x: number, y: number) => Rgb, dirt: Rgb, lamp: Lamp = DAY, shine = 0): this {
    const { px, sx, sy } = this, l = Math.hypot(...lamp.from), f = lamp.from.map((v) => v / l) as [number, number, number], plain = 0.12 + 0.88 * f[2];
    for (let j = 0; j < SIDE; j += 1) {
      for (let k = 0; k < SIDE; k += 1) {
        const i = j * SIDE + k, [lit, gleam] = this.lit(z, i, k, j, sx, sy, f), s = held(0.62 + 0.62 * (lit - plain) / plain * 1.35, 0.12, 1.12), own = colour((k + 0.5) * sx, (j + 0.5) * sy);
        const dark = held(1.5 * (0.6 - s));
        for (let c = 0; c < 3; c += 1) px[3 * i + c] = ((own[c] ?? 0) * (1 - 0.6 * dark) + (dirt[c] ?? 0) * 0.6 * dark) * (0.35 + 0.92 * s) + shine * gleam;
      }
    }
    return this;
  }

  /** The finished picture as sRGB bytes in a slot of an atlas `stride` texels wide. */
  into(data: Uint8Array, stride: number, col: number, row: number): void {
    for (let j = 0, i = 0; j < SIDE; j += 1) {
      let at = 4 * ((row * SIDE + j) * stride + col * SIDE);
      for (let k = 0; k < SIDE; k += 1, i += 3, at += 4) {
        for (let c = 0; c < 3; c += 1) data[at + c] = Math.round(255 * held(this.px[i + c] ?? 0));
        data[at + 3] = 255;
      }
    }
  }
}
