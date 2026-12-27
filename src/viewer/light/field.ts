/**
 * The light field: the light that reaches every place in and round the museum after it has bounced, traced offline by scripts/light.ts and read here.
 * It holds sky light, lamp light and every bounce of the sun; the sun's own beam is drawn live with its shadow maps (./sun-shadows.ts).
 * Grids of probes cover the site, each finer one inside the next: the front, the Great Hall, the steps, the whole museum. Each probe keeps, per colour, the mean
 * radiance round it and the direction it leans to (order-one spherical harmonics), and how far it sees along each axis before a surface stops it, so that
 * light does not leak through a wall into the next room. The shader reads the same texels (./field-shader.ts), and the bake its own last result.
 * This module imports nothing, so the bake's workers can load it as it is.
 */

export type Triple = readonly [number, number, number];

/** One grid: probe (0, 0, 0) stands at `origin`, the next one `spacing` away on each axis, `size` probes on each. */
export interface Grid {
  readonly origin: Triple;
  readonly spacing: Triple;
  readonly size: Triple;
  /** How far under its lowest probes the grid still answers, in metres: down through the floor they stand over. */
  readonly below: number;
}

/** Four 32-bit words a probe; see `encodeProbe`. */
export const WORDS = 4;
/** The numbers `encodeProbe` packs: mean radiance and lean for red, green and blue, then the six distances. */
export const PROBE_FLOATS = 18;
/** The farthest a probe's axis distance reaches, in grid steps. Past one step the neighbour answers for the light. */
export const REACH = 1.5;
/** How far a surface point moves off its surface before it reads the grid, in grid steps: into the room, away from what lies behind the wall. */
export const LIFT = 0.3;
/** What a probe that only just does not see a point still counts for, over one that does: enough to answer where none sees it, too little to show through a wall. */
export const UNSEEN = 0.01;
/** How fast that falls, in halvings a grid step past what the probe sees: where none sees a point the least hidden answers. */
export const HIDING = 6;
/** At its foot a grid gives way to the next over this many metres, inside the floor. */
export const FOOT = 0.3;

export interface Field {
  /** Finest first. */
  readonly grids: readonly Grid[];
  /** The probes of each grid in turn, x fastest, then y, then z. */
  readonly texels: Uint32Array;
  /** What an open place on the ground sees, for every point outside the grids: red, green, blue, each mean and lean (12 numbers). */
  readonly open: readonly number[];
}

export const probesOf = (grid: Grid): number => grid.size[0] * grid.size[1] * grid.size[2];

/** Fit the largest volumes first, keeping the original indices for both the reader and the shader. */
export function packed(grids: readonly Grid[]): { readonly size: Triple; readonly at: readonly Triple[] } {
  const at: Triple[] = [];
  const fitted: { p: Triple; span: Triple }[] = [];
  const order = grids.map((grid, index) => ({ grid, index })).sort((a, b) => probesOf(b.grid) - probesOf(a.grid));
  let size: Triple = [0, 0, 0];
  const apart = (p: Triple, a: Triple, q: Triple, b: Triple): boolean => [0, 1, 2].some((i) => (p[i] ?? 0) + (a[i] ?? 0) <= (q[i] ?? 0) || (q[i] ?? 0) + (b[i] ?? 0) <= (p[i] ?? 0));
  order.forEach(({ grid, index }, n) => {
    const corners: Triple[] = n === 0 ? [[0, 0, 0]] : fitted.flatMap(({ p, span }): Triple[] => {
      const [w, h, d] = span;
      return [[p[0] + w, p[1], p[2]], [p[0], p[1] + h, p[2]], [p[0], p[1], p[2] + d]];
    });
    let best: { readonly p: Triple; readonly size: Triple; readonly volume: number } | null = null;
    for (const p of corners) {
      if (fitted.some(({ p: q, span }) => !apart(p, grid.size, q, span))) continue;
      const grown: Triple = [Math.max(size[0], p[0] + grid.size[0]), Math.max(size[1], p[1] + grid.size[1]), Math.max(size[2], p[2] + grid.size[2])];
      const volume = grown[0] * grown[1] * grown[2];
      if (best === null || volume < best.volume) best = { p, size: grown, volume };
    }
    if (best === null) throw new Error('light field: a grid finds no room beside the others.');
    fitted.push({ p: best.p, span: grid.size });
    at[index] = best.p;
    size = best.size;
  });
  return { size, at };
}

const EXPONENT_BIAS = 15;
const MANTISSA_BITS = 9;
const SHARED_MAX = ((2 ** MANTISSA_BITS - 1) / 2 ** MANTISSA_BITS) * 2 ** (31 - EXPONENT_BIAS);

/** Three positive numbers in 32 bits with one exponent between them, as WebGL's RGB9_E5. */
export function packShared(r: number, g: number, b: number): number {
  const cr = Math.min(SHARED_MAX, Math.max(0, r));
  const cg = Math.min(SHARED_MAX, Math.max(0, g));
  const cb = Math.min(SHARED_MAX, Math.max(0, b));
  const top = Math.max(cr, cg, cb);
  if (top < 2 ** -24) return 0;
  let exponent = Math.max(-EXPONENT_BIAS - 1, Math.floor(Math.log2(top))) + 1 + EXPONENT_BIAS;
  if (Math.round(top / 2 ** (exponent - EXPONENT_BIAS - MANTISSA_BITS)) === 2 ** MANTISSA_BITS) exponent += 1;
  const scale = 2 ** (exponent - EXPONENT_BIAS - MANTISSA_BITS);
  return (Math.round(cr / scale) | (Math.round(cg / scale) << 9) | (Math.round(cb / scale) << 18) | (exponent << 27)) >>> 0;
}

const signed = (v: number): number => Math.round(Math.min(1, Math.max(-1, v)) * 127) & 255;
const lean = (word: number, shift: number): number => Math.max(-1, ((word << (24 - shift)) >> 24) / 127);

/**
 * Packs one probe. `p` holds, for red, green then blue, the mean radiance and the three parts of its lean (0 for light from everywhere, length 1 for one
 * beam), 12 numbers; then the distances along -x, +x, -y, +y, -z, +z in grid steps. A probe whose distances are all 0 stands inside a solid.
 */
export function encodeProbe(p: ArrayLike<number>, out: Uint32Array, at: number): void {
  const n = (i: number): number => p[i] ?? 0;
  out[at] = packShared(n(0), n(4), n(8));
  out[at + 1] = (signed(n(1)) | (signed(n(2)) << 8) | (signed(n(3)) << 16) | (signed(n(5)) << 24)) >>> 0;
  out[at + 2] = (signed(n(6)) | (signed(n(7)) << 8) | (signed(n(9)) << 16) | (signed(n(10)) << 24)) >>> 0;
  let last = signed(n(11));
  for (let i = 0; i < 6; i += 1) last |= Math.round((Math.min(REACH, Math.max(0, n(12 + i))) / REACH) * 15) << (8 + 4 * i);
  out[at + 3] = last >>> 0;
}

/** The reverse of `encodeProbe`, into `out` from `to`. */
export function decodeProbe(words: Uint32Array, at: number, out: Float32Array, to = 0): void {
  const a = words[at] ?? 0;
  const b = words[at + 1] ?? 0;
  const c = words[at + 2] ?? 0;
  const d = words[at + 3] ?? 0;
  const scale = 2 ** ((a >>> 27) - EXPONENT_BIAS - MANTISSA_BITS);
  out[to] = (a & 511) * scale;
  out[to + 4] = ((a >>> 9) & 511) * scale;
  out[to + 8] = ((a >>> 18) & 511) * scale;
  out[to + 1] = lean(b, 0);
  out[to + 2] = lean(b, 8);
  out[to + 3] = lean(b, 16);
  out[to + 5] = lean(b, 24);
  out[to + 6] = lean(c, 0);
  out[to + 7] = lean(c, 8);
  out[to + 9] = lean(c, 16);
  out[to + 10] = lean(c, 24);
  out[to + 11] = lean(d, 0);
  for (let i = 0; i < 6; i += 1) out[to + 12 + i] = (((d >>> (8 + 4 * i)) & 15) / 15) * REACH;
}

/**
 * The light a matt surface facing (nx, ny, nz) takes from a colour's mean radiance and lean, over pi, so that times its albedo it is the radiance it sends on.
 * After Geomerics' reconstruction for order-one harmonics: exact for even light and for a single beam seen head on, never negative between them.
 */
export function facing(mean: number, x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
  const q = Math.min(1, Math.hypot(x, y, z));
  if (mean <= 0) return 0;
  if (q < 1e-4) return mean;
  const cosine = (x * nx + y * ny + z * nz) / q;
  const power = 1 + 2 * q;
  const even = (1 - q) / (1 + q);
  return mean * (even + (1 - even) * (power + 1) * Math.max(0, 0.5 + 0.5 * cosine) ** power);
}

/** Reads a field on the CPU as the shader does: `read` leaves the light at a point in `light` (12 numbers: mean and lean per colour, the lean times its mean). */
export class FieldReader {
  /** Red, green, blue: mean radiance, then the lean multiplied by it, as interpolated. */
  readonly light = new Float32Array(12);
  private readonly sum = new Float32Array(12);
  private readonly starts: readonly number[];
  private readonly grids: readonly Grid[];
  private readonly probes: Float32Array;
  /** The light of open air, as `light` holds it, but with the lean apart from the mean. */
  readonly open: readonly number[];

  constructor(grids: readonly Grid[], probes: Float32Array, open: readonly number[]) {
    this.grids = grids;
    this.probes = probes;
    this.open = open;
    let at = 0;
    this.starts = grids.map((g) => {
      const start = at;
      at += probesOf(g) * PROBE_FLOATS;
      return start;
    });
  }

  /** Decodes every probe of `field` once, for many reads. */
  static of(field: Field): FieldReader {
    const count = field.texels.length / WORDS;
    const probes = new Float32Array(count * PROBE_FLOATS);
    for (let i = 0; i < count; i += 1) decodeProbe(field.texels, i * WORDS, probes, i * PROBE_FLOATS);
    return new FieldReader(field.grids, probes, field.open);
  }

  /** The light round (x, y, z) for a surface facing (nx, ny, nz); a zero normal reads the point itself. */
  read(x: number, y: number, z: number, nx: number, ny: number, nz: number): Float32Array {
    this.light.fill(0);
    let left = 1;
    for (let i = 0; i < this.grids.length && left > 0; i += 1) {
      const grid = this.grids[i];
      if (grid === undefined) break;
      const share = Math.min(left, this.inside(grid, x, y, z));
      if (share <= 0) continue;
      this.gather(grid, this.starts[i] ?? 0, x, y, z, nx, ny, nz, share);
      left -= share;
    }
    if (left > 0) for (let c = 0; c < 12; c += 1) this.light[c] = (this.light[c] ?? 0) + left * (this.open[c] ?? 0) * (c % 4 === 0 ? 1 : (this.open[c - (c % 4)] ?? 0));
    return this.light;
  }

  /** The light a surface at (x, y, z) facing the normal takes, over pi, per colour. */
  irradiance(x: number, y: number, z: number, nx: number, ny: number, nz: number, out: Float32Array): void {
    const l = this.read(x, y, z, nx, ny, nz);
    for (let c = 0; c < 3; c += 1) {
      const mean = l[4 * c] ?? 0;
      const over = mean > 0 ? 1 / mean : 0;
      out[c] = facing(mean, (l[4 * c + 1] ?? 0) * over, (l[4 * c + 2] ?? 0) * over, (l[4 * c + 3] ?? 0) * over, nx, ny, nz);
    }
  }

  /** 1 well inside a grid, falling to 0 over its last step, and at the bottom over the last of what lies `below`. */
  private inside(g: Grid, x: number, y: number, z: number): number {
    const edge = (v: number, axis: 0 | 1 | 2): number => {
      const t = (v - g.origin[axis]) / g.spacing[axis];
      return Math.min(t, g.size[axis] - 1 - t);
    };
    const up = g.size[1] - 1 - (y - g.origin[1]) / g.spacing[1];
    const foot = (y - g.origin[1] + g.below) / FOOT;
    return Math.min(1, Math.max(0, Math.min(edge(x, 0), up, foot, edge(z, 2))));
  }

  private gather(g: Grid, start: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, share: number): void {
    const { origin, spacing, size } = g;
    // The point as it stands and lifted off its surface, in grid steps.
    const step = Math.min(spacing[0], spacing[1], spacing[2]) * LIFT;
    const px = Math.min(size[0] - 1.001, Math.max(0, (x + nx * step - origin[0]) / spacing[0]));
    const py = Math.min(size[1] - 1.001, Math.max(0, (y + ny * step - origin[1]) / spacing[1]));
    const pz = Math.min(size[2] - 1.001, Math.max(0, (z + nz * step - origin[2]) / spacing[2]));
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const iz = Math.floor(pz);
    let total = 0;
    const sum = this.sum.fill(0);
    for (let k = 0; k < 8; k += 1) {
      const ox = k & 1;
      const oy = (k >> 1) & 1;
      const oz = k >> 2;
      const at = start + (ix + ox + size[0] * (iy + oy + size[1] * (iz + oz))) * PROBE_FLOATS;
      const dx = px - ix - ox;
      const dy = py - iy - oy;
      const dz = pz - iz - oz;
      const near = (1 - Math.abs(dx)) * (1 - Math.abs(dy)) * (1 - Math.abs(dz));
      const reachX = this.probes[at + 12 + (dx > 0 ? 1 : 0)] ?? 0;
      const reachY = this.probes[at + 14 + (dy > 0 ? 1 : 0)] ?? 0;
      const reachZ = this.probes[at + 16 + (dz > 0 ? 1 : 0)] ?? 0;
      const sees = seen(dx, reachX) * seen(dy, reachY) * seen(dz, reachZ);
      const past = Math.max(0, Math.abs(dx) - reachX) + Math.max(0, Math.abs(dy) - reachY) + Math.max(0, Math.abs(dz) - reachZ);
      // A probe behind the surface answers for little of its light: it stands in the next room more often than not.
      const tx = -dx * spacing[0];
      const ty = -dy * spacing[1];
      const tz = -dz * spacing[2];
      const wrap = 0.5 + (0.5 * (tx * nx + ty * ny + tz * nz)) / Math.max(1e-4, Math.hypot(tx, ty, tz));
      const w = near * (wrap * wrap * wrap + 0.02) * (sees + UNSEEN * 2 ** (-HIDING * past)) + 1e-9;
      total += w;
      for (let c = 0; c < 3; c += 1) {
        const mean = (this.probes[at + 4 * c] ?? 0) * w;
        sum[4 * c] = (sum[4 * c] ?? 0) + mean;
        for (let a = 1; a < 4; a += 1) sum[4 * c + a] = (sum[4 * c + a] ?? 0) + mean * (this.probes[at + 4 * c + a] ?? 0);
      }
    }
    for (let c = 0; c < 12; c += 1) this.light[c] = (this.light[c] ?? 0) + (share * (sum[c] ?? 0)) / total;
  }
}

/** Whether a probe that sees `reach` steps along an axis sees a point `offset` steps along it, over a soft edge of a fifth of a step. */
export function seen(offset: number, reach: number): number {
  return Math.min(1, Math.max(0, (reach + 0.1 - Math.abs(offset)) / 0.2));
}
