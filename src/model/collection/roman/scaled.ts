/** A part of a group modelled at another scale: a child beside a grown woman. Worker-safe. */
import { Field } from '../sculpture/field.js';
import type { Disp, MassOptions } from '../sculpture/field.js';
import { I3, mm, rot } from '../sculpture/vec.js';
import type { M3, V3 } from '../sculpture/vec.js';

/** Whatever is added to it lands in `into`, `times` the size, turned by `axes` about the ground's middle, which stands at `ground`. */
export class Scaled extends Field {
  constructor(private readonly into: Field, private readonly ground: V3, private readonly times: number, private readonly axes: M3 = I3) {
    super();
  }

  /** A place in the part's own measures, in the group's. */
  at(p: V3): V3 {
    const q = rot(this.axes, p);
    return [this.ground[0] + this.times * q[0], this.ground[1] + this.times * q[1], this.ground[2] + this.times * q[2]];
  }

  private pair(r: readonly [number, number]): [number, number] {
    return [r[0] * this.times, r[1] * this.times];
  }

  private options(given: MassOptions): MassOptions {
    const { disp, reach, k, ...rest } = given;
    const { ground: o, axes: m, times: s } = this;
    const out: { -readonly [K in keyof MassOptions]: MassOptions[K] } = { ...rest, k: (k ?? 0) * s };
    if (disp) {
      const own: Disp = (x, y, z) => {
        const [a, b, c] = [(x - o[0]) / s, (y - o[1]) / s, (z - o[2]) / s];
        return s * disp(m[0][0] * a + m[0][1] * b + m[0][2] * c, m[1][0] * a + m[1][1] * b + m[1][2] * c, m[2][0] * a + m[2][1] * b + m[2][2] * c);
      };
      out.disp = own;
      out.reach = (reach ?? 0.02) * s;
    }
    return out;
  }

  override ellipsoid(c: V3, r: V3, basis: M3 = I3, o: MassOptions = {}): number {
    return this.into.ellipsoid(this.at(c), [r[0] * this.times, r[1] * this.times, r[2] * this.times], mm(this.axes, basis), this.options(o));
  }

  override cone(a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], basis: M3, o: MassOptions = {}): number {
    return this.into.cone(this.at(a), this.at(b), this.pair(ra), this.pair(rb), mm(this.axes, basis), this.options(o));
  }

  override box(c: V3, half: V3, basis: M3 = I3, round = 0, o: MassOptions = {}): number {
    return this.into.box(this.at(c), [half[0] * this.times, half[1] * this.times, half[2] * this.times], mm(this.axes, basis), round * this.times, this.options(o));
  }

  override apart(...limbs: readonly (() => void)[]): void {
    this.into.apart(...limbs);
  }

  override half(p: V3, basis: M3, o: MassOptions = {}, within?: { readonly c: V3; readonly r: number }): number {
    return this.into.half(this.at(p), mm(this.axes, basis), this.options(o), within && { c: this.at(within.c), r: within.r * this.times });
  }
}
