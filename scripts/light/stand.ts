/**
 * Where each probe of the light bake stands, and the places the page may ask it about. A probe whose grid point lies in a wall, a pier or a floor could say nothing,
 * just where the corners of a room ask most, so it stands in the open beside that point instead: there where it sees most of what the probes round it do not.
 * The page still reads it as if it stood on the grid. No imports at run time.
 */
import type { Grid } from '../../src/viewer/light/field.js';
import type { Views } from './sight.js';
import type { Tracer, TriangleSet } from './tracer.js';

export type Place = [number, number, number];

/** Surfaces met along one direction before a place is taken to lie out of reach. */
const THROUGH = 8;
/** How far beside its grid point a probe may stand, in grid steps: less than halfway to the next. */
const ASIDE = [0.24, 0.45] as const;
/** What a place that another probe sees already counts for, over one that none does. */
const SERVED = 0.08;
/** Lines straight up this far beside a place, in metres, to count the solids that hold it: apart, so that a seam under one of them does not decide. */
const BESIDE: readonly (readonly [number, number])[] = [[0.0013, 0.0017], [-0.0021, 0.0011], [0.0007, -0.0019]];
/** How far off its front, in metres, a face is asked whether other stone holds it. */
const LET_IN = 0.004;
/** Of the places round a grid point in a solid, the ones that matter most are enough to choose by. */
const ENOUGH = 48;

export class Stands {
  private readonly tracer: Tracer;
  private readonly set: TriangleSet;
  private readonly lift: number;
  /** Directions the places are looked for along, and the few that tell a solid from the open. */
  private readonly about: Float32Array;
  private readonly few: Float32Array;
  /** Per grid, what is known of its points: 1 open, 2 in a solid. */
  private readonly known = new Map<Grid, Uint8Array>();
  /** The places round the grid point last asked for: x, y, z and weight. */
  private readonly places: Float32Array;
  private count = 0;

  constructor(tracer: Tracer, set: TriangleSet, lift: number, about: Float32Array, few: Float32Array) {
    this.tracer = tracer;
    this.set = set;
    this.lift = lift;
    this.about = about;
    this.few = few;
    this.places = new Float32Array(4 * (2 * THROUGH * (about.length / 3) + 27));
  }

  /**
   * Whether (x, y, z) lies in a solid: too many ways out of it lead through the back of one, or the faces over it say so. The first alone misses a place just
   * under a surface that another piece stands on, or among pieces let into one another, since most ways out meet the other piece's front.
   */
  solid(x: number, y: number, z: number): boolean {
    const { tracer, few } = this;
    let met = 0;
    let back = 0;
    for (let i = 0; i < few.length; i += 3) {
      const hit = tracer.first(x, y, z, few[i] ?? 0, few[i + 1] ?? 0, few[i + 2] ?? 0, 80);
      if (hit === -1) continue;
      met += 1;
      if (tracer.side < 0 && (this.set.words[hit] ?? 0) >>> 24 === 0) back += 1;
    }
    return (back > 0.25 * (few.length / 3) && back > 0.35 * met) || BESIDE.filter(([dx, dz]) => tracer.round(x + dx, y, z + dz) > 0).length > 1;
  }

  /** The place the probe of the grid point (i, j, k) stands on. */
  of(grid: Grid, i: number, j: number, k: number): Place {
    const { origin, spacing } = grid;
    const at: Place = [origin[0] + i * spacing[0], origin[1] + j * spacing[1], origin[2] + k * spacing[2]];
    if (!this.pointInSolid(grid, i, j, k)) return at;
    this.gather(at, grid);
    if (this.count === 0) return at;
    const chosen = this.unserved(grid, i, j, k);
    let best: Place = at;
    let most = 0;
    for (const aside of ASIDE) {
      for (let n = 0; n < 26; n += 1) {
        const m = n < 13 ? n : n + 1;
        const c: Place = [at[0] + ((m % 3) - 1) * aside * spacing[0], at[1] + ((Math.floor(m / 3) % 3) - 1) * aside * spacing[1], at[2] + (Math.floor(m / 9) - 1) * aside * spacing[2]];
        let score = 0;
        for (const p of chosen) if (this.sees(c, p)) score += this.places[p + 3] ?? 0;
        // A solid's inside sees no place off its outside, save through a gap in the model.
        if (score > most * 1.02 && !this.solid(...c)) {
          most = score;
          best = c;
        }
      }
    }
    return best;
  }

  /** The places the page may ask the probe of the grid point `at` about, and whether it sees them from `stand`, into `views` in grid steps from `at`. */
  viewsFrom(stand: Place, at: Place, grid: Grid, views: Views): Views {
    const { spacing, origin } = grid;
    this.gather(at, grid);
    views.count = 0;
    for (let n = 0; n < this.count; n += 1) {
      const p = 4 * n;
      // Under its lowest probes a grid answers as at them.
      const y = Math.max(this.places[p + 1] ?? 0, origin[1]);
      views.add(((this.places[p] ?? 0) - at[0]) / spacing[0], (y - at[1]) / spacing[1], ((this.places[p + 2] ?? 0) - at[2]) / spacing[2], this.sees(stand, p), this.places[p + 3] ?? 0);
    }
    return views;
  }

  private sees(from: Place, p: number): boolean {
    const [dx, dy, dz] = [(this.places[p] ?? 0) - from[0], (this.places[p + 1] ?? 0) - from[1], (this.places[p + 2] ?? 0) - from[2]];
    const d = Math.max(1e-6, Math.hypot(dx, dy, dz));
    return this.tracer.clear(from[0], from[1], from[2], dx / d, dy / d, dz / d, d);
  }

  private pointInSolid(grid: Grid, i: number, j: number, k: number): boolean {
    const { origin, spacing, size } = grid;
    let known = this.known.get(grid);
    if (known === undefined) {
      known = new Uint8Array(size[0] * size[1] * size[2]);
      this.known.set(grid, known);
    }
    const n = i + size[0] * (j + size[1] * k);
    if (known[n] === 0) known[n] = this.solid(origin[0] + i * spacing[0], origin[1] + j * spacing[1], origin[2] + k * spacing[2]) ? 2 : 1;
    return known[n] === 2;
  }

  /** The places that matter most to the grid point (i, j, k), by what they weigh, less so those one of the other seven probes about them sees; their weights change. */
  private unserved(grid: Grid, i: number, j: number, k: number): number[] {
    const { origin, spacing, size } = grid;
    const mine = [i, j, k] as const;
    const order = Array.from({ length: this.count }, (_, n) => 4 * n).sort((a, b) => (this.places[b + 3] ?? 0) - (this.places[a + 3] ?? 0) || a - b).slice(0, ENOUGH);
    for (const p of order) {
      const cell = [0, 1, 2].map((a) => Math.min(size[a] ?? 1, Math.max(0, Math.floor(((this.places[p + a] ?? 0) - (origin[a] ?? 0)) / (spacing[a] ?? 1)))));
      let served = false;
      for (let n = 0; n < 8 && !served; n += 1) {
        const c = [(cell[0] ?? 0) + (n & 1), (cell[1] ?? 0) + ((n >> 1) & 1), (cell[2] ?? 0) + (n >> 2)] as const;
        if (c.some((v, a) => v >= (size[a] ?? 1)) || c.every((v, a) => v === mine[a]) || this.pointInSolid(grid, ...c)) continue;
        served = this.sees([origin[0] + c[0] * spacing[0], origin[1] + c[1] * spacing[1], origin[2] + c[2] * spacing[2]], p);
      }
      if (served) this.places[p + 3] = (this.places[p + 3] ?? 0) * SERVED;
    }
    return order;
  }

  /** Finds the places round `at`: off every surface within a step of it, whatever stands between; and, for what moves about, a few in the open. */
  private gather(at: Place, grid: Grid): void {
    const { tracer, about } = this;
    const [x, y, z] = at;
    const [sx, sy, sz] = grid.spacing;
    const least = Math.min(sx, sy, sz);
    const lift = least * this.lift;
    this.count = 0;
    // From the open the first face met is in sight. Of those behind it, and of all that are met from inside a solid, some are let into other stone.
    const open = tracer.round(x, y, z) === 0;
    const add = (px: number, py: number, pz: number, weight: number): void => {
      if (py < grid.origin[1] - grid.below) return;
      if (Math.max(Math.abs(px - x) / sx, Math.abs(Math.max(py, grid.origin[1]) - y) / sy, Math.abs(pz - z) / sz) >= 1) return;
      this.places.set([px, py, pz, weight], 4 * this.count);
      this.count += 1;
    };
    for (let i = 0; i < about.length; i += 3) {
      const [dx, dy, dz] = [about[i] ?? 0, about[i + 1] ?? 0, about[i + 2] ?? 0];
      const far = 1.25 / Math.max(Math.abs(dx) / sx, Math.abs(dy) / sy, Math.abs(dz) / sz);
      let from = 0;
      for (let k = 0; k < THROUGH && from < far; k += 1) {
        const hit = tracer.first(x + dx * from, y + dy * from, z + dz * from, dx, dy, dz, far - from);
        if (hit === -1) break;
        const t = from + tracer.t;
        from = t + 2e-3;
        const [nx, ny, nz] = this.normal(hit);
        const sheet = (this.set.words[hit] ?? 0) >>> 24 === 1;
        // No room sees a face let into another piece's stone. Taken for a hidden place, it would cost the probe its sight of what lies beside it.
        if (!sheet && !(open && k === 0) && tracer.round(x + dx * t + nx * LET_IN, y + dy * t + ny * LET_IN, z + dz * t + nz * LET_IN) > 0) continue;
        // Even over the surfaces, not over the sphere: a far or slanting one is met by fewer rays.
        const weight = Math.min(6, (t / least) ** 2 / Math.max(0.12, Math.abs(nx * dx + ny * dy + nz * dz)));
        add(x + dx * t + nx * lift, y + dy * t + ny * lift, z + dz * t + nz * lift, weight);
        // A sheet has a room on either side.
        if (sheet) add(x + dx * t - nx * lift, y + dy * t - ny * lift, z + dz * t - nz * lift, weight);
      }
    }
    for (let i = 0; i < 27; i += 1) if (i !== 13) add(x + ((i % 3) - 1) * 0.6 * sx, y + ((Math.floor(i / 3) % 3) - 1) * 0.6 * sy, z + (Math.floor(i / 9) - 1) * 0.6 * sz, 0.15);
  }

  /** The unit normal of a triangle's front. */
  normal(hit: number): Place {
    const { triangles } = this.set;
    const e = hit * 9;
    const [ax, ay, az] = [triangles[e + 3] ?? 0, triangles[e + 4] ?? 0, triangles[e + 5] ?? 0];
    const [bx, by, bz] = [triangles[e + 6] ?? 0, triangles[e + 7] ?? 0, triangles[e + 8] ?? 0];
    const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const l = 1 / Math.max(1e-20, Math.hypot(nx, ny, nz));
    return [nx * l, ny * l, nz * l];
  }
}
