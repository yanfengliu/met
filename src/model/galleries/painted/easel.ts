/**
 * An easel for original drawings (./read.ts). Use 128 cells to a side in the gallery atlas and 384 for a close study. Paint is laid on it by plain
 * arithmetic, so a page's helper draws it (src/viewer/help.ts) and a test in Node can look at it. Places are measured in the picture's own height, x from its
 * left edge and y down from its top; `a` is its width in the same measure. Colours are sRGB, 0 to 1, mixed as a painter mixes them.
 */
import { SAMPLE_SIDE } from '../samples-decode.js';

export type Rgb = readonly [number, number, number];
export type V2 = readonly [number, number];
export const SIDE = SAMPLE_SIDE;

// A wash or a woven pattern can ask for the same pigment at every cell.
const pigments = new Map<string, Rgb>();
export const rgb = (hex: string): Rgb => {
  const known = pigments.get(hex);
  if (known) return known;
  const v = Number.parseInt(hex.slice(1), 16);
  const colour: Rgb = [(v >>> 16) / 255, ((v >>> 8) & 255) / 255, (v & 255) / 255];
  pigments.set(hex, colour);
  return colour;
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
interface Light {
  lit: number;
  shine: number;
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
  const x0 = i & m, x1 = (i + 1) & m, y0 = (j & m) * TILE, y1 = ((j + 1) & m) * TILE;
  return ((cloud[y0 + x0] ?? 0) * (1 - s) + (cloud[y0 + x1] ?? 0) * s) * (1 - t) + ((cloud[y1 + x0] ?? 0) * (1 - s) + (cloud[y1 + x1] ?? 0) * s) * t;
}

/** One coat, rounded to the easel's precision only after mixing. */
function blend(px: Float32Array, at: number, weight: number, r: number, g: number, b: number): void {
  const red = px[at] ?? 0, green = px[at + 1] ?? 0, blue = px[at + 2] ?? 0;
  px[at] = red + (r - red) * weight;
  px[at + 1] = green + (g - green) * weight;
  px[at + 2] = blue + (b - blue) * weight;
}

export class Easel {
  readonly px: Float32Array;
  private depth?: { z: Float32Array; who: Uint8Array; cover: Float32Array };
  private s = 0;
  /** A cell's width and height, and how soft an edge is. */
  private readonly sx: number;
  private readonly sy: number;
  readonly soft: number;

  constructor(readonly a: number, seed: number, readonly side: number = SIDE) {
    this.px = new Float32Array(side * side * 3);
    this.sy = 1 / side;
    this.sx = a / this.side;
    this.soft = 0.75 * Math.max(this.sx, this.sy);
    this.reseed(seed);
    // A ground coat, so that nothing is left bare.
    const { px } = this;
    for (let i = 0; i < px.length; i += 3) {
      px[i] = GROUND[0];
      px[i + 1] = GROUND[1];
      px[i + 2] = GROUND[2];
    }
  }

  /** Start a separate sequence for marks that must agree across canvas sizes. */
  reseed(seed: number): void {
    this.s = (seed * 7919 + 104729) | 0;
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
    const { px, sx, sy } = this;
    for (let j = 0, i = 0; j < this.side; j += 1) {
      for (let k = 0; k < this.side; k += 1, i += 3) {
        const c = at((k + 0.5) * sx, (j + 0.5) * sy);
        px[i] = c[0];
        px[i + 1] = c[1];
        px[i + 2] = c[2];
      }
    }
    return this;
  }
  /** One colour above, another below, clouds of `stir` between. */
  wash(top: Rgb, foot: Rgb, stir = 0.04, f = 0.9, y0 = 0, y1 = 1): this {
    const o = this.r(), { sx, sy, px } = this;
    const r = foot[0] - top[0], g = foot[1] - top[1], b = foot[2] - top[2];
    const j0 = Math.max(0, Math.floor(y0 / sy)), j1 = Math.min(this.side - 1, Math.floor(y1 / sy));
    for (let j = j0; j <= j1; j += 1) {
      const y = (j + 0.5) * sy, base = (y - y0) / (y1 - y0);
      for (let k = 0; k < this.side; k += 1) {
        const d = drift((k + 0.5) * sx + o, y + o * 3, f), t = held(base + d * 0.18), grain = d * stir;
        blend(px, 3 * (j * this.side + k), 1, top[0] + r * t + grain, top[1] + g * t + grain, top[2] + b * t + grain);
      }
    }
    return this;
  }

  /** Lays paint in a box: how much of each cell it covers, and its colour there. */
  lay(x0: number, y0: number, x1: number, y1: number, cover: (x: number, y: number) => number, colour: Rgb | ((x: number, y: number) => Rgb), alpha = 1): this {
    const { sx, sy, px } = this, plain = typeof colour === 'function' ? null : colour;
    const k0 = Math.max(0, Math.floor(x0 / sx)), k1 = Math.min(this.side - 1, Math.floor(x1 / sx)), j0 = Math.max(0, Math.floor(y0 / sy)), j1 = Math.min(this.side - 1, Math.floor(y1 / sy));
    for (let j = j0; j <= j1; j += 1) {
      const y = (j + 0.5) * sy;
      for (let k = k0; k <= k1; k += 1) {
        const x = (k + 0.5) * sx, w = cover(x, y) * alpha;
        if (w <= 0.004) continue;
        const c = plain ?? (colour as (x: number, y: number) => Rgb)(x, y);
        blend(px, 3 * (j * this.side + k), w > 1 ? 1 : w, c[0], c[1], c[2]);
      }
    }
    return this;
  }

  private cell(x: number, y: number): number {
    const k = held(Math.floor(x / this.sx), 0, this.side - 1), j = held(Math.floor(y / this.sy), 0, this.side - 1);
    return 3 * (j * this.side + k);
  }
  /** The colour on the easel at a place. */
  seen(x: number, y: number): Rgb {
    const i = this.cell(x, y);
    return [this.px[i] ?? 0, this.px[i + 1] ?? 0, this.px[i + 2] ?? 0];
  }

  /** One stroke, `long` and `wide`, its way `turn` from level (down to the right). */
  dab(x: number, y: number, turn: number, long: number, wide: number, colour: Rgb, alpha = 1): this {
    const { sx, sy, soft, px } = this;
    const c = Math.cos(turn), s = Math.sin(turn), half = Math.max(long / 2, 0.001), w = Math.max(wide / 2, soft * 0.6);
    // A stroke fits inside its centre line padded by the bristles and their soft edge. A picture can have thousands.
    const span = Math.max(0, half - w), across = Math.abs(c) * span + w + soft, down = Math.abs(s) * span + w + soft;
    const k0 = Math.max(0, Math.floor((x - across) / sx)), k1 = Math.min(this.side - 1, Math.floor((x + across) / sx));
    const j0 = Math.max(0, Math.floor((y - down) / sy)), j1 = Math.min(this.side - 1, Math.floor((y + down) / sy));
    for (let j = j0; j <= j1; j += 1) {
      const dy = (j + 0.5) * sy - y;
      for (let k = k0; k <= k1; k += 1) {
        const dx = (k + 0.5) * sx - x, along = Math.abs(dx * c + dy * s) - half + w, off = Math.abs(dy * c - dx * s);
        const d = Math.sqrt((along > 0 ? along : 0) ** 2 + off * off) - w;
        const v = held(0.5 - d / (1.4 * soft)) * alpha;
        if (v <= 0.004) continue;
        blend(px, 3 * (j * this.side + k), v > 1 ? 1 : v, colour[0], colour[1], colour[2]);
      }
    }
    return this;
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
    const { sx, sy, soft, px } = this;
    const [w0, w1] = typeof width === 'number' ? [width, width] : width, n = points.length - 1;
    for (let i = 0; i < n; i += 1) {
      const p = points[i] ?? [0, 0], q = points[i + 1] ?? p, r0 = Math.max(soft * 0.55, (w0 + ((w1 - w0) * i) / n) / 2), r1 = Math.max(soft * 0.55, (w0 + ((w1 - w0) * (i + 1)) / n) / 2);
      const dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy || 1e-9, out = Math.max(r0, r1) + soft;
      const j0 = Math.max(0, Math.floor((Math.min(p[1], q[1]) - out) / sy)), j1 = Math.min(this.side - 1, Math.floor((Math.max(p[1], q[1]) + out) / sy));
      for (let j = j0; j <= j1; j += 1) {
        // Clip the centre line to a strip about this row. A diagonal crosses only a few of its cells.
        const y = (j + 0.5) * sy - p[1];
        const a = dy === 0 ? p[0] : p[0] + dx * held((y - out) / dy), b = dy === 0 ? q[0] : p[0] + dx * held((y + out) / dy);
        const k0 = Math.max(0, Math.floor((Math.min(a, b) - out) / sx)), k1 = Math.min(this.side - 1, Math.floor((Math.max(a, b) + out) / sx));
        for (let k = k0; k <= k1; k += 1) {
          const x = (k + 0.5) * sx - p[0], t = held((x * dx + y * dy) / l), ex = x - dx * t, ey = y - dy * t;
          const v = held(0.5 - (Math.sqrt(ex * ex + ey * ey) - r0 - (r1 - r0) * t) / (1.4 * soft)) * alpha;
          if (v <= 0.004) continue;
          blend(px, 3 * (j * this.side + k), v > 1 ? 1 : v, colour[0], colour[1], colour[2]);
        }
      }
    }
    return this;
  }

  /** A shape by its corners, filled even and odd; `colour` may change from place to place. */
  shape(points: readonly V2[], colour: Rgb | ((x: number, y: number) => Rgb), alpha = 1): this {
    const e = 1.4 * this.soft;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const edges = points.map(([ax, ay], i) => {
      x0 = Math.min(x0, ax);
      x1 = Math.max(x1, ax);
      y0 = Math.min(y0, ay);
      y1 = Math.max(y1, ay);
      const [bx, by] = points[i === 0 ? points.length - 1 : i - 1] ?? [ax, ay], dx = bx - ax, dy = by - ay;
      return { ax, ay, by, dx, dy, l: dx * dx + dy * dy || 1e-9, top: Math.min(ay, by) - e, bottom: Math.max(ay, by) + e, left: Math.min(ax, bx) - e, right: Math.max(ax, bx) + e, crossing: -Infinity };
    });
    const near: typeof edges = [];
    let row = NaN, count = 0;
    return this.lay(x0 - e, y0 - e, x1 + e, y1 + e, (u, v) => {
      // An edge affects this row only if it crosses it or lies within the soft fringe. Keep the same even-odd test at each cell.
      if (v !== row) {
        row = v;
        count = 0;
        for (const edge of edges) {
          if (v < edge.top || v > edge.bottom) continue;
          const { ax, ay, by, dx, dy } = edge;
          edge.crossing = ay > v !== by > v ? (dx * (v - ay)) / dy + ax : -Infinity;
          if (dy !== 0) {
            const a = ax + dx * held((v - ay - e) / dy), b = ax + dx * held((v - ay + e) / dy);
            edge.left = Math.min(a, b) - e;
            edge.right = Math.max(a, b) + e;
          }
          near[count++] = edge;
        }
      }
      let inside = false, least = 1e9;
      for (let i = 0; i < count; i += 1) {
        const edge = near[i];
        if (!edge) continue;
        if (u < edge.crossing) inside = !inside;
        if (u < edge.left || u > edge.right) continue;
        const x = u - edge.ax, y = v - edge.ay, t = held((x * edge.dx + y * edge.dy) / edge.l);
        const ex = x - edge.dx * t, ey = y - edge.dy * t, d = ex * ex + ey * ey;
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
    const e = 2 / this.side;
    const tone = (x: number, y: number): number => {
      const i = this.cell(x, y);
      return 0.3 * (this.px[i] ?? 0) + 0.55 * (this.px[i + 1] ?? 0) + 0.15 * (this.px[i + 2] ?? 0);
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
    const { z, who, cover, box: [k0, j0, k1, j1] } = deep, { px } = this, l = Math.hypot(...lamp.from), f = lamp.from.map((v) => v / l) as [number, number, number];
    const light = { lit: 0, shine: 0 };
    for (let j = j0; j <= j1; j += 1) {
      for (let k = k0; k <= k1; k += 1) {
        const i = j * this.side + k, w = cover[i] ?? 0, m = masses[who[i] ?? 0];
        if (w <= 0.004 || !m) continue;
        this.illuminate(z, i, k, j, f, m.shine ?? 0, light);
        const s = held(light.lit), shine = light.shine;
        for (let c = 0; c < 3; c += 1) {
          const own = m.colour[c] ?? 0, tone = own * ((lamp.shade[c] ?? 0.3) + ((lamp.warm[c] ?? 1) - (lamp.shade[c] ?? 0.3)) * s) + shine;
          px[3 * i + c] = (px[3 * i + c] ?? 0) + (tone - (px[3 * i + c] ?? 0)) * w;
        }
      }
    }
    return this;
  }

  /** How bright a place of a height map is. Reuse one reading across the surface and calculate the gleam only on polished material. */
  private illuminate(z: Float32Array, i: number, k: number, j: number, f: readonly [number, number, number], polish: number, light: Light): void {
    const { sx, sy } = this, here = z[i] ?? 0;
    const l = k > 0 ? z[i - 1] ?? here : here, r = k < this.side - 1 ? z[i + 1] ?? here : here;
    const u = j > 0 ? z[i - this.side] ?? here : here, d = j < this.side - 1 ? z[i + this.side] ?? here : here;
    const most = 3 * Math.max(sx, sy), gx = held(r - l, -most, most) / (2 * sx), gy = held(d - u, -most, most) / (2 * sy), n = 1 / Math.sqrt(1 + gx * gx + gy * gy);
    const cos = held((-gx * f[0] - gy * f[1] + f[2]) * n);
    // What lies lower than its neighbours is in their shade.
    const four = 4;
    const far = ((k >= four ? z[i - four] ?? here : here) + (k < this.side - four ? z[i + four] ?? here : here)
      + (j >= four ? z[i - four * this.side] ?? here : here) + (j < this.side - four ? z[i + four * this.side] ?? here : here)) / 4;
    const hollow = held((far - here) / (5 * Math.max(sx, sy)), -0.25, 1);
    light.lit = 0.12 + 0.88 * cos - 0.4 * hollow;
    light.shine = polish === 0 ? 0 : polish * cos ** 18;
  }

  /** The masses' heights, whose each cell is, and how much of it is covered. */
  private deep(masses: readonly Mass[], join: number): { readonly z: Float32Array; readonly who: Uint8Array; readonly cover: Float32Array; readonly box: readonly [number, number, number, number] } | null {
    // A sitter can be modelled in many passes. Reuse the three maps within this picture.
    this.depth ??= { z: new Float32Array(this.side * this.side), who: new Uint8Array(this.side * this.side), cover: new Float32Array(this.side * this.side) };
    const { sx, sy } = this, { z, who, cover } = this.depth, e = 1.2 * this.soft;
    z.fill(-0.02);
    who.fill(0);
    cover.fill(0);
    let k0 = this.side, j0 = this.side, k1 = -1, j1 = -1;
    masses.forEach(({ a, b = a, ra, rb = ra, z: up = 0, round = 1, folds, hem = 9 }, at) => {
      const out = Math.max(ra, rb) + e, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1e-9, long = Math.sqrt(l);
      const kk0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - out) / sx)), kk1 = Math.min(this.side - 1, Math.floor((Math.max(a[0], b[0]) + out) / sx));
      const jj0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - out) / sy)), jj1 = Math.min(this.side - 1, Math.floor((Math.max(a[1], b[1]) + out) / sy));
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
          const i = j * this.side + k, had = cover[i] ?? 0;
          // The rim of a mass that lies on another leaves it alone: a cell is one's or the other's.
          if (w <= 0.5 && had >= w) continue;
          const q = d >= r ? 0 : Math.sqrt(1 - (d / r) * (d / r));
          let h = up + round * r * q;
          if (folds) {
            const side = (x * dy - y * dx) / long / r, along = (t * long) / r;
            h += folds[1] * r * Math.sin(folds[0] * (Math.asin(held(side, -1, 1)) + (folds[2] ?? 0) * along)) * held(1.5 * q);
          }
          const before = z[i] ?? 0;
          if (had < 0.02) {
            z[i] = h;
            who[i] = at;
          } else {
            const near = join > 0 && had > 0.5 ? held(1 - Math.abs(h - before) / join) : 0;
            z[i] = Math.max(h, before) + 0.25 * join * near * near;
            if (h > before) who[i] = at;
          }
          cover[i] = Math.max(had, w);
        }
      }
    });
    return k1 < 0 ? null : { z, who, cover, box: [k0, j0, k1, j1] };
  }

  /** Masses carved in the ground itself: their heights are added to `into`, a height map of the whole picture. */
  carve(into: Float32Array, masses: readonly Mass[], join = 0.01): void {
    const deep = this.deep(masses, join);
    if (!deep) return;
    const [x0, y0, x1, y1] = deep.box;
    for (let y = y0; y <= y1; y += 1) {
      for (let i = y * this.side + x0; i <= y * this.side + x1; i += 1) {
        const w = deep.cover[i] ?? 0;
        if (w > 0) into[i] = Math.max(into[i] ?? 0, (into[i] ?? 0) * (1 - w) + Math.max(0, deep.z[i] ?? 0) * w);
      }
    }
  }

  /** The whole picture as one carved face, `colour` its stone, `dirt` what lies in its hollows. */
  relief(z: Float32Array, colour: (x: number, y: number) => Rgb, dirt: Rgb, lamp: Lamp = DAY, shine = 0): this {
    const { px, sx, sy } = this, l = Math.hypot(...lamp.from), f = lamp.from.map((v) => v / l) as [number, number, number], plain = 0.12 + 0.88 * f[2];
    const light = { lit: 0, shine: 0 };
    for (let j = 0; j < this.side; j += 1) {
      for (let k = 0; k < this.side; k += 1) {
        const i = j * this.side + k;
        this.illuminate(z, i, k, j, f, shine, light);
        const s = held(0.62 + 0.62 * (light.lit - plain) / plain * 1.35, 0.12, 1.12), own = colour((k + 0.5) * sx, (j + 0.5) * sy);
        const dark = held(1.5 * (0.6 - s));
        for (let c = 0; c < 3; c += 1) px[3 * i + c] = ((own[c] ?? 0) * (1 - 0.6 * dark) + (dirt[c] ?? 0) * 0.6 * dark) * (0.35 + 0.92 * s) + light.shine;
      }
    }
    return this;
  }

  /** The finished picture as sRGB bytes in a slot of an atlas `stride` texels wide. */
  into(data: Uint8Array, stride: number, col: number, row: number): void {
    const { px } = this;
    for (let j = 0, i = 0; j < this.side; j += 1) {
      let at = 4 * ((row * this.side + j) * stride + col * this.side);
      for (let k = 0; k < this.side; k += 1, i += 3, at += 4) {
        // Uint8Array truncates, so half a step rounds these non-negative channels to the nearest byte.
        data[at] = 255 * held(px[i] ?? 0) + 0.5;
        data[at + 1] = 255 * held(px[i + 1] ?? 0) + 0.5;
        data[at + 2] = 255 * held(px[i + 2] ?? 0) + 0.5;
        data[at + 3] = 255;
      }
    }
  }
}
