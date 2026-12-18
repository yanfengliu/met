/**
 * The horse's rig, as the armour kit gives it (../../armour/horse.ts): the joints of each leg in the side view and the
 * lofts its bard is laid on. The body takes both as they are, so it stands in the armour's frame and pose by construction: hooves on y = 0,
 * facing +X, its right side at +Z. Only types are imported from the armour kit, so neither kit loads the other at run time.
 */
import type { HorseLofts, P2, SideJoints } from '../../armour/horse.js';
import type { Loft } from '../../armour/loft.js';
import { STATION } from '../field.js';
import { add, mul, norm, sub } from '../vec.js';
import type { V3 } from '../vec.js';

export type { HorseLofts, HorsePose, SideJoints } from '../../armour/horse.js';

/** What the body is built from: the armour kit's `horseJoints(pose)` and `horseLofts(pose)`. */
export interface HorseRig {
  readonly joints: readonly SideJoints[];
  readonly lofts: HorseLofts;
}

export const v3 = (p: { readonly x: number; readonly y: number; readonly z: number }): V3 => [p.x, p.y, p.z];
/** A point of a leg's side view at the leg's place across the horse. */
export const at = (p: P2, z: number): V3 => [p[0], p[1], z];

/** A bone's frame in the side view: its direction from `a` to `b`, its front (the direction turned a quarter forward) and its length. */
export interface Bone {
  readonly a: V3;
  readonly b: V3;
  readonly dir: V3;
  readonly front: V3;
  readonly length: number;
}

export function bone(a: V3, b: V3): Bone {
  const d = sub(b, a);
  const length = Math.hypot(d[0], d[1], d[2]);
  const dir = norm(d);
  return { a, b, dir, front: norm([-dir[1], dir[0], 0]), length };
}

/** The point `u` of the way along a bone, moved `fwd` metres to its front, `up` back along it and `out` to the side (+Z). */
export function on(b: Bone, u: number, fwd = 0, out = 0, up = 0): V3 {
  return add(add(add(b.a, mul(b.dir, u * b.length - up)), mul(b.front, fwd)), [0, 0, out]);
}

/** A loft of the armour kit as the field's loft stations, `n` of them from t0 to t1, each section shrunk by `shrink(t)` = [side, front, back] metres. */
export function stations(loft: Loft, t0: number, t1: number, n: number, shrink: (t: number) => readonly [number, number, number] = () => [0, 0, 0]): Float64Array {
  const out = new Float64Array(n * STATION);
  const rings = Array.from({ length: n }, (_, i) => loft.ring(t0 + ((t1 - t0) * i) / (n - 1)));
  rings.forEach((r, i) => {
    const t = t0 + ((t1 - t0) * i) / (n - 1);
    const prev = rings[Math.max(0, i - 1)] ?? r;
    const next = rings[Math.min(n - 1, i + 1)] ?? r;
    // The spine's direction of increasing t, and the section's own axes as the loft placed them (square to the spine).
    const tangent = norm(sub(v3(next.c), v3(prev.c)));
    const side = norm(v3(r.s));
    const front = norm(v3(r.f));
    const [ds, df, db] = shrink(t);
    const k = i * STATION;
    out.set([...v3(r.c), ...tangent, ...side, ...front, Math.max(0.004, r.w - ds), Math.max(0.004, r.fd - df), Math.max(0.004, r.bd - db), r.nf, r.nb], k);
  });
  return out;
}

/** A point of an armour loft's section: angle `a` from the front axis toward the side axis, as the armour kit's `ringPoint` (no ridge). */
export function ringAt(loft: Loft, t: number, a: number, off = 0): V3 {
  const r = loft.ring(t);
  const pw = (v: number, n: number): number => (v < 0 ? -1 : 1) * Math.abs(v) ** (2 / n);
  const s = Math.sin(a);
  const c = Math.cos(a);
  const front = c >= 0;
  const n = front ? r.nf : r.nb;
  const x = r.w * pw(s, n);
  const z = (front ? r.fd : r.bd) * pw(c, n);
  const l = Math.hypot(x / (r.w * r.w), z / ((front ? r.fd : r.bd) ** 2)) || 1;
  const nx = x / (r.w * r.w) / l;
  const nz = z / ((front ? r.fd : r.bd) ** 2) / l;
  return add(add(v3(r.c), mul(v3(r.s), x + nx * off)), mul(v3(r.f), z + nz * off));
}
