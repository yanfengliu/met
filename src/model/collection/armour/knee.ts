/**
 * A riding knee's plates, bent round the knee (./leg.ts builds them straight, along the bisector of the leg's two bones): the poleyn skinned
 * round the knee's hinge so that its top lame lies along the cuisse and its bottom lame along the greave, fitted under the cuisse's edge, and the
 * cuisse's lining carried onto the shin. A standing leg is never bent, so a standing armour's bytes do not depend on this file.
 */
import { Vector3 } from './vec.js';

import { step } from './curve.js';
import type { Side } from './rig.js';
import type { Sculpt } from './sculpt.js';

/** A bent knee's hinge: the knee, the bisector of the leg's two bones, the hinge's axis and half the bend; none for a straight leg. */
function hinge(side: Side): { readonly at: Vector3; readonly along: Vector3; readonly thigh: Vector3; readonly axis: Vector3; readonly half: number } | undefined {
  const thigh = new Vector3().subVectors(side.knee, side.hip).normalize();
  const shin = new Vector3().subVectors(side.ankle, side.knee).normalize();
  const axis = new Vector3().crossVectors(thigh, shin);
  if (axis.length() < 1e-6) return undefined;
  return { at: side.knee, along: thigh.clone().add(shin).normalize(), thigh, axis: axis.normalize(), half: Math.acos(Math.min(1, thigh.dot(shin))) / 2 };
}

/**
 * Bends a riding knee's poleyn, built straight along the bisector of the leg's two bones, round the knee's hinge: a vertex `t` along the bisector
 * from the knee turns by up to half the bend, toward the thigh above the knee and the shin below it, smoothly from the cop's middle (unturned to
 * 1.2 cm out) to the run's ends (turned whole 7.8 cm out). The top lame then lies along the cuisse and the bottom lame along the greave as on a
 * straight leg, tucked under the one and over the other, and the lames fan open over the outside of the bend with their overlaps kept.
 */
export function bendPoleyn(sc: Sculpt, from: number, to: number, side: Side): void {
  const h = hinge(side);
  if (h === undefined) return;
  const offset = new Vector3();
  sc.deform(from, to, (p, n) => {
    const t = offset.subVectors(p, h.at).dot(h.along);
    const turn = Math.sign(t) * h.half * step(0.012, 0.078, Math.abs(t));
    p.copy(offset.applyAxisAngle(h.axis, turn).add(h.at));
    n.applyAxisAngle(h.axis, turn);
  });
}

/**
 * Fits a riding knee's bent poleyn to the cuisse's lower edge, which on the rider's shorter thigh ends wider than the poleyn's top lame: round the
 * thigh's axis, the cuisse's turned-in edge (its innermost vertices where it ends, `end` above the knee) and the top lame (its outer face from 1 cm
 * above that to its own edge) are each read as a radius by bearing, and every layer of the poleyn moves out by the difference less `GAP`, in full
 * from `end` up and
 * tapering to nothing 3 cm lower; so the top lame lies just inside the cuisse's turned-in edge, no sight line passes between them into the
 * cuisse, and the poleyn's own layers keep their order.
 */
export function fitUnderCuisse(sc: Sculpt, cuisse: readonly [number, number], poleyn: readonly (readonly [number, number])[], side: Side, end: number): void {
  const h = hinge(side);
  if (h === undefined) return;
  const GAP = 0.003;
  const up = new Vector3(0, 1, 0).addScaledVector(h.thigh, -h.thigh.y).normalize();
  const across = new Vector3().crossVectors(h.thigh, up);
  const radial = new Vector3();
  // A vertex's height above the knee along the thigh, its bearing round the thigh's axis and its radius from it (`radial` is left pointing out).
  const where = (p: Vector3): { readonly s: number; readonly bearing: number; readonly r: number } => {
    radial.subVectors(p, h.at);
    const s = -radial.dot(h.thigh);
    radial.addScaledVector(h.thigh, s);
    return { s, bearing: Math.atan2(radial.dot(across), radial.dot(up)), r: radial.length() };
  };
  // By bearing (to the degree), the widest (or innermost) radius of the vertices between `lo` and `hi` above the knee, as a sorted ring of
  // samples; then each sample the widest (innermost) within 6° of it, so that a lone vertex of another face makes no notch.
  const ring = (ranges: readonly (readonly [number, number])[], lo: number, hi: number, widest: boolean): (readonly [number, number])[] => {
    const pick = widest ? Math.max : Math.min;
    const found = new Map<number, number>();
    for (const [from, to] of ranges) {
      sc.deform(from, to, (p) => {
        const w = where(p);
        if (w.s < lo || w.s > hi) return;
        const key = Math.round((w.bearing * 180) / Math.PI);
        const was = found.get(key);
        found.set(key, was === undefined ? w.r : pick(was, w.r));
      });
    }
    const sorted = [...found].sort((a, b) => a[0] - b[0]);
    return sorted.map(([deg]) => [(deg * Math.PI) / 180, pick(...sorted.filter(([d]) => Math.abs(d - deg) <= 6).map(([, q]) => q))] as const);
  };
  // A ring's radius at `bearing`, linear between its samples, round the back past its last.
  const at = (samples: readonly (readonly [number, number])[], bearing: number): number => {
    const n = samples.length;
    for (let k = 0; k < n; k++) {
      const [b0, r0] = samples[k] ?? [0, 0];
      const [b1, r1] = samples[(k + 1) % n] ?? [0, 0];
      const span = k === n - 1 ? b1 + 2 * Math.PI - b0 : b1 - b0;
      const into = (bearing - b0 + 4 * Math.PI) % (2 * Math.PI);
      if (into <= span) return r0 + ((r1 - r0) * into) / Math.max(span, 1e-9);
    }
    return samples[0]?.[1] ?? 0;
  };
  const lip = ring([cuisse], end - 0.002, end + 0.002, false);
  const lame = ring(poleyn, end + 0.01, end + 0.035, true);
  if (lip.length < 3 || lame.length < 3) return;
  for (const [from, to] of poleyn) {
    sc.deform(from, to, (p) => {
      const w = where(p);
      const weight = step(end - 0.03, end, w.s);
      if (weight === 0 || w.r < 1e-6) return;
      const shift = Math.min(0.02, Math.max(-0.004, at(lip, w.bearing) - GAP - at(lame, w.bearing)));
      p.addScaledVector(radial.normalize(), shift * weight);
    });
  }
}

/** Bends the end of a riding leg's cuisse lining that reaches past the knee (it fills under the poleyn) round the knee's hinge onto the shin. */
export function bendLining(sc: Sculpt, from: number, to: number, side: Side): void {
  const h = hinge(side);
  if (h === undefined) return;
  const offset = new Vector3();
  sc.deform(from, to, (p, n) => {
    const s = offset.subVectors(p, h.at).dot(h.thigh);
    if (s <= 0) return;
    const turn = 2 * h.half * Math.min(1, s / 0.03);
    p.copy(offset.applyAxisAngle(h.axis, turn).add(h.at));
    n.applyAxisAngle(h.axis, turn);
  });
}
