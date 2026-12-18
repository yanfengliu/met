/**
 * Rows: where a wrap's rays start and which way they go. A tube's rows are rings round a path of placed sections, with a fan at either end that
 * closes it into a cap; a ball's rows are one fan about its centre; `blend` makes the rows between two, so a tube can run into a ball (a neck into a
 * head) as one grid.
 */
import { cross, dot, lerp, mad, norm, sub } from './vec.js';
import type { V3 } from './vec.js';

export interface Row {
  /** Where this row's rays start. */
  readonly o: V3;
  /** The tube's direction here, and the direction of angle 0 (front); orthonormal. Angle 90° is axis × front. */
  readonly axis: V3;
  readonly front: V3;
  /** 0: rays square to the axis. ±π/2: along it (a pole). */
  readonly tilt: number;
  /** The farthest a ray goes, and where it starts looking. */
  readonly reach: number;
  readonly from?: number;
}

/** A placed section of a tube. */
export interface TubePoint {
  readonly o: V3;
  readonly axis: V3;
  readonly front: V3;
  readonly reach: number;
}

/** Evenly spaced angles round a full turn, starting at `start`. */
export function turn(n: number, start = 0): number[] {
  return Array.from({ length: n }, (_, i) => start + (2 * Math.PI * i) / n);
}

/** `n` values from a to b inclusive. */
export function span(a: number, b: number, n: number): number[] {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / Math.max(1, n - 1));
}

/** `front` made square to `axis`. */
export function square(axis: V3, front: V3): V3 {
  return norm(mad(front, axis, -dot(front, axis)));
}

/**
 * A tube's rows along a path of placed sections, with a fanned cap at either end. With `tilt` every ring is a cone of that tilt, and the caps fan
 * from it to the poles.
 */
export function tubeRows(points: readonly TubePoint[], cap: { start?: number; end?: number; startReach?: number; endReach?: number; tilt?: number } = {}): Row[] {
  const rows: Row[] = [];
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  if (firstPoint === undefined || lastPoint === undefined) return rows;
  const tilt0 = cap.tilt ?? 0;
  const nStart = cap.start ?? 0;
  for (let k = 0; k < nStart; k++) {
    const tilt = -Math.PI / 2 + (tilt0 + Math.PI / 2) * (k / nStart);
    rows.push({ o: firstPoint.o, axis: norm(firstPoint.axis), front: norm(firstPoint.front), tilt, reach: cap.startReach ?? firstPoint.reach });
  }
  for (const p of points) rows.push({ o: p.o, axis: norm(p.axis), front: norm(p.front), tilt: tilt0, reach: p.reach });
  const nEnd = cap.end ?? 0;
  for (let k = 1; k <= nEnd; k++) {
    const tilt = tilt0 + (Math.PI / 2 - tilt0) * (k / nEnd);
    rows.push({ o: lastPoint.o, axis: norm(lastPoint.axis), front: norm(lastPoint.front), tilt, reach: cap.endReach ?? lastPoint.reach });
  }
  return rows;
}

/** A ball's rows: one fan about a point, from tilt `from` to tilt `to` (radians). */
export function fanRows(o: V3, axis: V3, front: V3, tilts: readonly number[], reach: number, from = 0): Row[] {
  const a = norm(axis);
  const f = square(a, front);
  return tilts.map((tilt) => ({ o, axis: a, front: f, tilt, reach, from }));
}

/** The `n` rows between two rows, neither included: origins, frames, tilts and reaches go evenly from one to the other. */
export function blend(a: Row, b: Row, n: number): Row[] {
  const rows: Row[] = [];
  for (let k = 1; k <= n; k++) {
    const t = k / (n + 1);
    const axis = norm(lerp(a.axis, b.axis, t));
    rows.push({ o: lerp(a.o, b.o, t), axis, front: square(axis, lerp(a.front, b.front, t)), tilt: a.tilt + (b.tilt - a.tilt) * t, reach: a.reach + (b.reach - a.reach) * t, from: (a.from ?? 0) + ((b.from ?? 0) - (a.from ?? 0)) * t });
  }
  return rows;
}

/** A smooth path through posed points: the row origins of a bent tube, with each row's axis and front. */
export function path(points: readonly V3[], fronts: readonly V3[], reaches: readonly number[], n: number): TubePoint[] {
  const m = points.length - 1;
  const at = (i: number): V3 => points[Math.max(0, Math.min(m, i))] ?? [0, 0, 0];
  const out: TubePoint[] = [];
  const sample = (u: number): V3 => {
    const i = Math.min(m - 1, Math.floor(u));
    const t = u - i;
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c = (k: 0 | 1 | 2): number => {
      const [a, b, cc, d] = [p0[k], p1[k], p2[k], p3[k]];
      return 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t * t + (-a + 3 * b - 3 * cc + d) * t * t * t);
    };
    return [c(0), c(1), c(2)];
  };
  for (let q = 0; q < n; q++) {
    const u = (q / Math.max(1, n - 1)) * m;
    const i = Math.min(m - 1, Math.floor(u));
    const t = u - i;
    const o = sample(u);
    const axis = norm(sub(sample(Math.min(m, u + 0.01)), sample(Math.max(0, u - 0.01))));
    const front = norm(lerp(fronts[i] ?? [0, 0, 1], fronts[i + 1] ?? [0, 0, 1], t));
    const reach = (reaches[i] ?? 0.1) + ((reaches[i + 1] ?? 0.1) - (reaches[i] ?? 0.1)) * t;
    out.push({ o, axis, front: square(axis, front), reach });
  }
  return out;
}

export const side = cross;
