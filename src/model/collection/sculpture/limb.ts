/** Anatomical branches in the control net. A torso cut from side to side over
 * the shoulder gives two matching openings, each centred on the deltoid.
 * Angular zero on both is towards the front of the chest. */
import { opening } from './cage.js';
import type { Cage, Patch } from './cage.js';
import { TAU } from './carve.js';
import { add, basisFrom, between, cross, lerp, mad, norm, rot, sub } from './vec.js';
import type { V3 } from './vec.js';

export interface Limb {
  /** Centres, width, depth. The first and last may give their own plane normals. */
  rows: readonly (readonly [number, number, number, number, number])[];
  forward: V3;
  start: V3;
  end?: V3;
  sculpt?: (u: V3, angle: number, row: number) => V3;
  tip?: V3;
  /** A continuous hand can take over here in place of an end cap. */
  finish?: (cage: Cage, ring: readonly number[], axis: V3, front: V3) => void;
}

/** Follow the bones with a transported elliptical cross-section. Ring planes
 * anticipate steep bends to leave room for the inside of the elbow. */
export function branch(cage: Cage, first: readonly number[], arm: Limb): void {
  const pts: V3[] = arm.rows.map(([x, y, z]) => [x, y, z]);
  const point = (i: number): V3 => pts[i] ?? [0, 0, 0];
  const step = (i: number): V3 => norm(sub(point(i + 1), point(i)));
  const axes = pts.map((_, j) => {
    if (!j) return norm(arm.start);
    if (j === pts.length - 1) return norm(arm.end ?? step(j - 1));
    return norm(add(step(j - 1), step(j)));
  });
  for (let t = 0; t < 2; t++) {
    const prev = [...axes];
    for (let i = 1; i + 1 < axes.length; i++) {
      const mid = prev[i] ?? arm.start;
      const before = prev[i - 1] ?? mid, after = prev[i + 1] ?? mid;
      axes[i] = norm(lerp(mid, norm(add(before, after)), .33));
    }
  }
  let axis = norm(arm.start), front = basisFrom(axis, arm.forward)[2];
  let ring = first;
  for (const [j, [, , , w, d]] of arm.rows.entries()) {
    const next = axes[j] ?? axis;
    front = norm(rot(between(axis, next), front));
    axis = next;
    const width = cross(axis, front);
    const after = cage.row(first.map((_, i) => {
      const a = i * TAU / first.length;
      const p = mad(mad(point(j), front, d * Math.cos(a)), width, w * Math.sin(a));
      return arm.sculpt?.(p, a, j) ?? p;
    }));
    cage.join(ring, after);
    ring = after;
  }
  if (arm.finish) arm.finish(cage, ring, axis, front);
  else cage.cap(ring, false, arm.tip);
}

/** Start a pair of arms from a trunk's horizontal rings. */
export function shoulders(cage: Cage, body: number[][], bottom: number, left: Limb, right: Limb): void {
  const q = (body[0]?.length ?? 0) / 4;
  const at = (centre: number): Patch => ({ x: centre - 2, y: bottom, w: 4, h: 4 });
  const a = at(q), b = at(3 * q);
  cage.skin(body, [a, b]);
  cage.cap(body[0] ?? [], true);
  cage.cap(body.at(-1) ?? []);
  branch(cage, opening(body, a, 14), left);
  branch(cage, opening(body, b, 6), right);
}
