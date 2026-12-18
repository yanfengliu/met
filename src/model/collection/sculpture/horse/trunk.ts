/**
 * The trunk's, the neck's and the tail's masses. Where the bard and the saddle sit, the surface is the armour kit's own loft drawn a little
 * inside itself, so every plate still clears it: the trunk from croup to breast above the belly, the neck all round (the mail curtain covers it),
 * the dock under the tail guard. Below and between them it is modelled: the belly's round fall, the brisket and the chest's two muscles between
 * the forelegs, the buttocks either side of the tail, the sheath. The tail is hair hanging from the dock close behind the quarters to the hocks.
 */
import { CARVE } from '../field.js';
import { add, basisFrom, mul, norm, sub } from '../vec.js';

const smooth = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
import type { V3 } from '../vec.js';
import type { Beast, Into } from './beast.js';
import type { Leg } from './legs.js';
import { stations, v3 } from './rig.js';
import type { HorseRig } from './rig.js';

/** Where the neck meets the trunk, the dock meets the quarters and the neck meets the head: the centres the fields fade from. */
export interface Junctions {
  readonly neck: V3;
  readonly dock: V3;
  readonly throat: V3;
}

export function junctions(rig: HorseRig): Junctions {
  const l = rig.lofts;
  return { neck: v3(l.neck.ring(0.08).c), dock: [-0.79, 1.3, 0], throat: v3(l.neck.ring(0.97).c) };
}

/** The trunk's masses go into its own field whole and into each leg's, the neck's and the tail's near where they join it. */
export function trunkInto(legs: readonly Leg[], j: Junctions): Into[] {
  return ['trunk', ...legs.map((g): Into => [g.region, g.junction, g.hind ? 0.25 : 0.22, g.hind ? 0.46 : 0.42]), ['neck', j.neck, 0.24, 0.44], ['tail', j.dock, 0.1, 0.22]];
}

export function trunk(b: Beast, rig: HorseRig, legs: readonly Leg[], j: Junctions): void {
  const T = trunkInto(legs, j);
  b.own('trunk');
  // The barrel: the armour's trunk loft, drawn in by 9 mm over the back and sides. Its underside is flat (a slab's edge), so from the girth
  // to the flank it is drawn up 9 cm and the belly's round mass below makes the underside: deepest just behind the girth, rising into the
  // flank, the flank folding in before the stifle.
  // Behind the belly the flank's round mass carries the turn of the barrel into the underside back to the stifle, so no edge runs there.
  const lift = (x: number): number => 0.004 + 0.086 * Math.min(smooth((x + 0.72) / 0.24), smooth((0.7 - x) / 0.2));
  b.loft(T, stations(rig.lofts.trunk, -0.8, 0.81, 56, (x) => [0.009, 0.009, lift(x)]), 0);
  b.ell(T, [0.08, 1.0, 0], [0.53, 0.226, 0.224], undefined, { k: 0.08 });
  b.ell(T, [-0.37, 1.0, 0], [0.27, 0.17, 0.215], basisFrom(norm([1, 0.18, 0]), [0, 0, 1]), { k: 0.08 });
  for (const sd of [-1, 1]) b.ell(T, [-0.37, 0.96, sd * 0.235], [0.07, 0.09, 0.03], basisFrom(norm([0.5, 1, 0]), [0, 0, sd]), { op: CARVE, k: 0.05 });
  // The brisket under the chest, between and behind the forelegs, and the chest's two muscles in front between them.
  b.ell(T, [0.5, 0.99, 0], [0.28, 0.11, 0.165], undefined, { k: 0.07 });
  for (const sd of [-1, 1]) b.ell(T, [0.735, 1.0, sd * 0.07], [0.07, 0.115, 0.075], basisFrom(norm([0.25, 1, 0]), [1, 0, 0]), { k: 0.05 });
  b.ell(T, [0.77, 1.02, 0], [0.012, 0.09, 0.018], undefined, { op: CARVE, k: 0.03 });
  // The buttocks either side of the tail, below the crupper's edge, and the cleft between them under the dock.
  for (const sd of [-1, 1]) b.ell(T, [-0.715, 1.055, sd * 0.1], [0.095, 0.14, 0.11], basisFrom(norm([-0.25, 1, 0]), [1, 0, 0]), { k: 0.06 });
  b.ell(T, [-0.82, 1.04, 0], [0.04, 0.12, 0.012], undefined, { op: CARVE, k: 0.04 });
  // The sheath, under the belly in front of the hind legs.
  b.ell(T, [-0.27, 0.815, 0], [0.09, 0.048, 0.044], basisFrom(norm([1, 0.3, 0]), [0, 0, 1]), { k: 0.035 });
  // The belly's back end rose 18 cm in 11 as a wall, and from the trunk's rays (going down and out from its middle) the inner thighs above it
  // were only ever seen edge-on, so the wrap spanned the slot between them with long triangles (a web under the belly). A ramp from behind
  // the sheath up into the groin, and the groin filled to 0.9 m between the thighs, make it a trough the rays see; lower, the groin hung
  // between the thighs like a pot from behind.
  // (basisFrom(axis, front) puts an ellipsoid's first radius across the axis and the front, here the height; the second along the axis.)
  b.ell(T, [-0.47, 0.875, 0], [0.06, 0.17, 0.1], basisFrom(norm([1, -0.4, 0]), [0, 0, 1]), { k: 0.06 });
  b.ell(T, [-0.63, 0.975, 0], [0.075, 0.15, 0.1], basisFrom(norm([1, -0.2, 0]), [0, 0, 1]), { k: 0.06 });
}

export function neck(b: Beast, rig: HorseRig, j: Junctions): void {
  const N: Into[] = ['neck', ['trunk', j.neck, 0.24, 0.44], ['head', j.throat, 0.12, 0.26]];
  b.own('neck');
  // The neck: the armour's loft, drawn in by 7 mm all round (the mail curtain hangs 8 mm off it); the windpipe along its underside.
  b.loft(N, stations(rig.lofts.neck, 0, 1, 26, () => [0.007, 0.007, 0.007]), 0);
  const l = rig.lofts.neck;
  const throat = (t: number, inside: number): V3 => {
    const r = l.ring(t);
    return add(v3(r.c), mul(v3(r.f), -(r.bd - inside)));
  };
  // In short pieces, so it follows the throat's curve (one straight piece stands out of the curve by 5 cm).
  const ts = [0.92, 0.8, 0.68, 0.56, 0.44, 0.34, 0.25];
  for (let i = 0; i + 1 < ts.length; i++) {
    const t0 = ts[i] ?? 0;
    const t1 = ts[i + 1] ?? 0;
    const r = (t: number): readonly [number, number] => [0.03 + 0.009 * (0.92 - t), 0.034 + 0.009 * (0.92 - t)];
    b.cone(N, throat(t0, 0.05), throat(t1, 0.05), r(t0), r(t1), mul(v3(l.ring((t0 + t1) / 2).f), -1), { k: 0.015 });
  }
}

/**
 * A lock of the tail's hair: its owner's name, the points of its rope from inside the hair down to its tip, its half-width across the tail
 * and its half-thickness out from the tail's middle at each, and the way out from the middle at each (a lock is a ribbon lying on the tail).
 */
export interface Lock {
  readonly name: string;
  readonly pts: readonly V3[];
  readonly w: readonly number[];
  readonly t: readonly number[];
  readonly out: readonly V3[];
}

/** The tail's hair: its spine from under the tail guard down, its half-width across and half-depth along the horse at each point, and the locks out of its end. */
export interface TailShape {
  readonly spine: readonly V3[];
  readonly across: readonly number[];
  readonly along: readonly number[];
  readonly locks: readonly Lock[];
}

/**
 * The tail's hair as the Freyberg and the other mounted horses carry it: close against the buttocks (just behind them at the dock's level, in
 * the groove between them) and hanging nearly straight down, flattened side to side, ending well above the hocks; its locks are grooves the
 * wrap cuts in it, and three short locks out of its end twist together into one blunt point.
 */
export function tailShape(rig: HorseRig): TailShape {
  const loft = rig.lofts.tail;
  const c = (t: number): V3 => v3(loft.ring(t).c);
  // Under the crupper's edge (the Italian plate's reaches down to 1.04 m) the hair keeps to the dock's size.
  const spine: V3[] = [c(0.15), c(0.3), [-0.865, 1.06, 0], [-0.882, 0.97, 0], [-0.888, 0.89, 0], [-0.884, 0.82, 0], [-0.876, 0.77, 0]];
  // Fuller below the crupper's edge than it was (the photograph's tail is about 17 cm deep from the side at the hocks' height).
  const across = [0.05, 0.048, 0.05, 0.06, 0.064, 0.058, 0.04];
  const along = [0.046, 0.046, 0.048, 0.062, 0.07, 0.064, 0.04];
  const ropes: readonly (readonly V3[])[] = [
    [[-0.862, 0.84, -0.03], [-0.869, 0.775, -0.016], [-0.874, 0.715, -0.003]],
    [[-0.902, 0.84, 0.028], [-0.887, 0.77, 0.014], [-0.877, 0.702, 0.004]],
    [[-0.88, 0.84, 0.0], [-0.881, 0.775, 0.002], [-0.875, 0.726, 0.0]],
  ];
  const locks = ropes.map((pts, i): Lock => {
    const a = pts[0] ?? spine[0] ?? [0, 0, 0];
    const out = norm([a[0] + 0.884 + 1e-3, 0, a[2]]);
    return { name: `lock${String(i)}`, pts, w: [0.03, 0.024, 0.008], t: [0.022, 0.017, 0.006], out: [out, out, out] };
  });
  return { spine, across, along, locks };
}

export function tail(b: Beast, rig: HorseRig, j: Junctions): void {
  const L: Into[] = ['tail', ['trunk', j.dock, 0.09, 0.2]];
  const only: Into[] = ['tail'];
  b.own('tail');
  const loft = rig.lofts.tail;
  const c = (t: number): V3 => v3(loft.ring(t).c);
  // The dock, inside the tail guard's loft; then the hair's mass.
  const back: V3 = [-1, 0, 0];
  b.cone(L, sub(c(0), [-0.012, 0.012, 0]), c(0.15), [0.036, 0.034], [0.046, 0.042], back, { k: 0.03 });
  const shape = tailShape(rig);
  for (let i = 0; i + 1 < shape.spine.length; i++) {
    const a = shape.spine[i] ?? c(0.15);
    const e = shape.spine[i + 1] ?? a;
    b.cone(i === 0 ? L : only, a, e, [shape.across[i] ?? 0.05, shape.along[i] ?? 0.05], [shape.across[i + 1] ?? 0.05, shape.along[i + 1] ?? 0.05], back, { k: 0.03 });
  }
  for (const lock of shape.locks) {
    b.own(lock.name);
    for (let i = 0; i + 1 < lock.pts.length; i++) {
      const a = lock.pts[i] ?? c(0.4);
      const e = lock.pts[i + 1] ?? a;
      const out = norm(add(lock.out[i] ?? back, lock.out[i + 1] ?? back));
      b.cone(only, a, e, [lock.w[i] ?? 0.02, lock.t[i] ?? 0.02], [lock.w[i + 1] ?? 0.02, lock.t[i + 1] ?? 0.02], out, { k: 0.02 });
    }
  }
}
