/**
 * Beast: an animal's masses while they are built, in metres in the sculpture's own frame (fig.ts is the same for a figure on its skeleton). It
 * holds one field for each region of the body, the one unblended solid everything is shaded against, and the owners: a wrap draws the surface
 * of the owners it names. A mass goes into its own region's field whole and, fading with distance from a joint, into its neighbours' fields, so
 * two wraps find the same surface where they overlap and a part that only touches another (the tail on the buttocks, an elbow on the chest)
 * meets it in a crease, as flesh on flesh does.
 */
import type { Occluder } from '../cast.js';
import { CLIP, Field, STATION } from '../field.js';
import type { MassOptions } from '../field.js';
import { basisFrom, I3, len, sub } from '../vec.js';
import type { M3, V3 } from '../vec.js';

/** A region a mass goes into whole, or `[region, centre, r0, r1]`: into that region, fading away between r0 and r1 metres from the centre. */
export type Into = string | readonly [string, V3, number, number];

export class Beast {
  readonly fields = new Map<string, Field>();
  /** Every joined mass, unblended: what shades the surface. */
  readonly solid = new Field();
  readonly occluder: Occluder;
  /** Names the masses added from here on, for the debugging probe. */
  tag = '';
  private serial = 0;
  private readonly ownerNames: string[] = [''];
  private ownerId = 0;

  constructor(regions: readonly string[], scale: number) {
    for (const r of regions) this.fields.set(r, new Field());
    this.occluder = { field: this.solid, scale, strength: 1 };
  }

  field(region: string): Field {
    const f = this.fields.get(region);
    if (f === undefined) throw new Error(`Beast: no region "${region}"; there are ${[...this.fields.keys()].join(', ')}.`);
    return f;
  }

  /** The masses added from here on are the surface of `name`. */
  own(name: string): void {
    this.ownerId = this.owner(name);
    this.tag = name;
  }

  owner(name: string): number {
    const found = this.ownerNames.indexOf(name);
    if (found >= 0) return found;
    if (this.ownerNames.length >= 255) throw new Error('Beast: more than 254 owners');
    this.ownerNames.push(name);
    return this.ownerNames.length - 1;
  }

  owners(...names: string[]): number[] {
    return names.map((n) => this.owner(n));
  }

  private opts(o: MassOptions): MassOptions {
    return { ...o, name: o.name ?? `${this.tag}${String(this.serial++)}`, owner: o.owner ?? this.ownerId };
  }

  /** The fields a mass goes into, each with its taper; a mass wholly beyond a taper is left out of that field. */
  private targets(into: readonly Into[], o: MassOptions, centre: V3, bound: number): { field: Field; o: MassOptions }[] {
    const out: { field: Field; o: MassOptions }[] = [];
    for (const t of into) {
      if (typeof t === 'string') {
        out.push({ field: this.field(t), o });
        continue;
      }
      const [region, c, r0, r1] = t;
      if (len(sub(centre, c)) - bound > r1) continue;
      out.push({ field: this.field(region), o: { ...o, taper: { c, r0, r1 } } });
    }
    return out;
  }

  /** An ellipsoid at `c` with radii along the basis's axes. */
  ell(into: readonly Into[], c: V3, r: V3, basis: M3 = I3, o: MassOptions = {}): void {
    const opts = this.opts(o);
    for (const t of this.targets(into, opts, c, Math.max(r[0], r[1], r[2]))) t.field.ellipsoid(c, r, basis, t.o);
    if (o.op !== CLIP) this.solid.ellipsoid(c, r, basis, { op: o.op ?? 0 });
  }

  /** A round cone from `a` to `b`, its sections ellipses of radii [side, front] at each end; `front` is the way the section's front faces. */
  cone(into: readonly Into[], a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], front: V3, o: MassOptions = {}): void {
    if (len(sub(b, a)) < 1e-6) return;
    const basis = basisFrom(sub(b, a), front);
    const opts = this.opts(o);
    const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const bound = len(sub(b, a)) / 2 + Math.max(ra[0], ra[1], rb[0], rb[1]);
    for (const t of this.targets(into, opts, mid, bound)) t.field.cone(a, b, ra, rb, basis, t.o);
    if (o.op !== CLIP) this.solid.cone(a, b, ra, rb, basis, { op: o.op ?? 0 });
  }

  /** A box of half sizes along the basis's axes, its edges rounded by `round`. */
  box(into: readonly Into[], c: V3, half: V3, basis: M3, round: number, o: MassOptions = {}): void {
    const opts = this.opts(o);
    for (const t of this.targets(into, opts, c, len(half))) t.field.box(c, half, basis, round, t.o);
    if (o.op !== CLIP) this.solid.box(c, half, basis, round, { op: o.op ?? 0 });
  }

  /** A loft through `stations` (STATION numbers each, field.ts), its surface moved out by `grow`. */
  loft(into: readonly Into[], stations: Float64Array, grow: number, o: MassOptions = {}): void {
    const opts = this.opts(o);
    const n = Math.floor(stations.length / STATION);
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < n; i++) {
      cx += (stations[i * STATION] ?? 0) / n;
      cy += (stations[i * STATION + 1] ?? 0) / n;
      cz += (stations[i * STATION + 2] ?? 0) / n;
    }
    let bound = 0;
    for (let i = 0; i < n; i++) {
      const a = i * STATION;
      const r = Math.max(stations[a + 12] ?? 0, stations[a + 13] ?? 0, stations[a + 14] ?? 0);
      bound = Math.max(bound, Math.hypot((stations[a] ?? 0) - cx, (stations[a + 1] ?? 0) - cy, (stations[a + 2] ?? 0) - cz) + r);
    }
    for (const t of this.targets(into, opts, [cx, cy, cz], bound)) t.field.loft(stations, grow, t.o);
    if (o.op !== CLIP) this.solid.loft(stations, grow, { op: o.op ?? 0 });
  }

  /** A clip by the half-space behind the plane through `p` whose outward normal is the basis's y axis (never in the solid). */
  clip(into: readonly Into[], p: V3, basis: M3, o: MassOptions = {}, within?: { readonly c: V3; readonly r: number }): void {
    const opts = this.opts({ ...o, op: CLIP });
    for (const r of into) {
      const region = typeof r === 'string' ? r : r[0];
      this.field(region).half(p, basis, opts, within);
    }
  }
}
