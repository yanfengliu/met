/**
 * The small things that make a plate armour read as made: brass rivet heads along a border, velvet straps with their buckles, a rowel spur.
 */
import { Vector3 } from './vec.js';

import { ringNormal, ringPoint } from './loft.js';
import type { Loft } from './loft.js';
import type { Sculpt } from './sculpt.js';

type Warp = (t: number, a: number) => readonly [number, number];

/** Rivet heads on a loft's surface at `[t, a]` places (through `warp` when the plate has one), `off` above the surface. */
export function rivets(sc: Sculpt, loft: Loft, places: readonly (readonly [number, number])[], off: number | ((t: number, a: number) => number), warp?: Warp, r = 0.0034, role = 'gilt'): void {
  if (sc.far) return;
  sc.as(role, () => {
    for (const [t0, a0] of places) {
      const [t, a] = warp?.(t0, a0) ?? [t0, a0];
      const ring = loft.ring(t);
      sc.pyramid(ringPoint(ring, a, typeof off === 'function' ? off(t0, a0) : off), ringNormal(ring, a), r, r * 0.8, 6);
    }
  });
}

/**
 * A strap: a band through `points`, `width` wide (one width, or one per point), its face toward `out` (one direction, or one per point), and
 * `thick` through, with its sides and ends: leather or velvet 3 mm unless told, anything else 1.2 mm. Its sides and underside are shaded
 * darker, as the edges of velvet read.
 */
export function ribbon(sc: Sculpt, points: readonly Vector3[], out: Vector3 | readonly Vector3[], width: number | readonly number[], role = 'strap', thick?: number): void {
  if (sc.far) {
    // The far form: the ribbon's face alone, on every other point, standing a little off so that it is not lost in the plate under it.
    const keep = points.map((_, i) => i).filter((i) => i % 2 === 0 || i === points.length - 1);
    const left: Vector3[] = [];
    const right: Vector3[] = [];
    for (const i of keep) {
      const p = points[i];
      if (p === undefined) continue;
      const a = points[Math.max(0, i - 1)] ?? p;
      const b = points[Math.min(points.length - 1, i + 1)] ?? p;
      const n = (out instanceof Vector3 ? out : (out[i] ?? new Vector3(0, 0, 1))).clone().normalize();
      const wide = typeof width === 'number' ? width : (width[i] ?? width[0] ?? 0.02);
      const across = new Vector3().crossVectors(n, new Vector3().subVectors(b, a)).normalize().multiplyScalar(wide / 2);
      left.push(p.clone().sub(across).addScaledVector(n, 0.002));
      right.push(p.clone().add(across).addScaledVector(n, 0.002));
    }
    if (left.length >= 2) {
      sc.as(role, () => {
        sc.patch([left, right]);
      });
    }
    return;
  }
  const depth = thick ?? (role === 'strap' || role === 'leather' ? 0.003 : 0.0012);
  const left: Vector3[] = [];
  const right: Vector3[] = [];
  const leftUnder: Vector3[] = [];
  const rightUnder: Vector3[] = [];
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)] ?? p;
    const b = points[Math.min(points.length - 1, i + 1)] ?? p;
    const n = (out instanceof Vector3 ? out : (out[i] ?? new Vector3(0, 0, 1))).clone().normalize();
    const wide = typeof width === 'number' ? width : (width[i] ?? width[0] ?? 0.02);
    const across = new Vector3().crossVectors(n, new Vector3().subVectors(b, a)).normalize().multiplyScalar(wide / 2);
    left.push(p.clone().sub(across));
    right.push(p.clone().add(across));
    leftUnder.push(p.clone().sub(across).addScaledVector(n, -depth));
    rightUnder.push(p.clone().add(across).addScaledVector(n, -depth));
  });
  const first = points.length - 1;
  sc.as(role, () => {
    sc.patch([left, right]);
    sc.patch([rightUnder, leftUnder], { shade: () => 0.55 });
    sc.patch([leftUnder, left], { shade: () => 0.75 });
    sc.patch([right, rightUnder], { shade: () => 0.75 });
    const [l0, r0, lu0, ru0] = [left[0], right[0], leftUnder[0], rightUnder[0]];
    const [l1, r1, lu1, ru1] = [left[first], right[first], leftUnder[first], rightUnder[first]];
    if (l0 !== undefined && r0 !== undefined && lu0 !== undefined && ru0 !== undefined) sc.polygon([l0, r0, ru0, lu0], 0.75);
    if (l1 !== undefined && r1 !== undefined && lu1 !== undefined && ru1 !== undefined) sc.polygon([lu1, ru1, r1, l1], 0.75);
  });
}

/**
 * A buckle lying on a strap at `p`, facing `n`: a frame `size` across the strap with its tongue along it, the strap running along `along`
 * (upright when not given).
 */
export function buckle(sc: Sculpt, p: Vector3, n: Vector3, size = 0.012, along?: Vector3, role = 'gilt'): void {
  if (sc.far) return;
  const normal = n.clone().normalize();
  const lengthwise = (along ?? new Vector3(0, 1, 0)).clone().addScaledVector(normal, -(along ?? new Vector3(0, 1, 0)).dot(normal));
  if (lengthwise.lengthSq() < 1e-8) lengthwise.set(1, 0, 0).addScaledVector(normal, -normal.x);
  lengthwise.normalize();
  const crosswise = new Vector3().crossVectors(normal, lengthwise);
  const hx = size * 0.5;
  const hy = size * 0.4;
  const corner = (x: number, y: number): Vector3 => p.clone().addScaledVector(crosswise, x * hx).addScaledVector(lengthwise, y * hy);
  const bar = size * 0.08;
  sc.as(role, () => {
    sc.tube([corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)], [bar, bar, bar, bar, bar], 4);
    // The tongue, from the frame's lower bar across its middle to rest over the upper.
    sc.tube([corner(0, -1), corner(0, 1.15).addScaledVector(normal, bar)], [bar * 0.8, bar * 0.7], 4);
  });
}

/** A strap from a plate up to what it hangs from: riveted at the top under a gilt rosette, buckled lower down; from `low` to `high`, facing `n`. */
export function hanger(sc: Sculpt, low: Vector3, high: Vector3, n: Vector3, width = 0.02, role = 'strap'): void {
  const mid = low.clone().lerp(high, 0.5).addScaledVector(n, 0.004);
  const up = new Vector3().subVectors(high, low);
  ribbon(sc, [low, mid, high], n, width, role);
  buckle(sc, low.clone().lerp(high, 0.36).addScaledVector(n, 0.0045), n, width * 0.85, up);
  if (!sc.far) {
    sc.as('gilt', () => {
      sc.stud(low.clone().lerp(high, 0.86).addScaledVector(n, 0.0035), n, width * 0.3, width * 0.16, 8);
    });
  }
}

/** A rowel spur behind a heel at `heel`: its neck runs back along `back`, the rowel turns in the upright plane through it. */
export function spur(sc: Sculpt, heel: Vector3, back: Vector3, role = 'gilt'): void {
  if (sc.far) return;
  const dir = back.clone().normalize();
  const up = new Vector3(0, 1, 0);
  const end = heel.clone().addScaledVector(dir, 0.05).addScaledVector(up, 0.012);
  sc.as(role, () => {
    sc.tube([heel, end], [0.005, 0.0035], 4);
    const centre = end.clone().addScaledVector(dir, 0.016);
    const at = (k: number, r: number): Vector3 => {
      const a = (k * Math.PI) / 6;
      return centre.clone().addScaledVector(dir, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
    };
    for (let k = 0; k < 12; k += 2) {
      const kite = [centre, at(k - 1, 0.008), at(k, 0.02), at(k + 1, 0.008)];
      sc.polygon(kite);
    }
  });
}
