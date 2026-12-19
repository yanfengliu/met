/**
 * A loft round an upright axis fitted to the horse's trunk and neck, for a plate that follows the horse (35739's peytral, DT271714): at each
 * height, the superellipse through the horse's front, its side and its surface half way between, measured round the axis.
 */
import { Vector3 } from './vec.js';

import { span } from './curve.js';
import { along, ringPoint } from './loft.js';
import type { Loft, SectionRow } from './loft.js';
import type { HorseLofts } from './horse.js';

const power = (s: number, n: number): number => Math.sign(s) * Math.abs(s) ** (2 / n);

/** The distance from the axis, at the polar angle `th` (0 to π/2) from the front, of the superellipse with front `fd`, half width `w`, power `n`. */
function polar(fd: number, w: number, n: number, th: number): number {
  const a = Math.atan(((Math.tan(th) * fd) / w) ** (n / 2));
  return Math.hypot(w * power(Math.sin(a), n), fd * power(Math.cos(a), n));
}

/** The fitted loft, and how far the horse stands outside it at a height and an angle round it (0 where it lies within). */
export interface Fitted {
  readonly loft: Loft;
  readonly deficit: (y: number, a: number) => number;
}

const cache = new WeakMap<HorseLofts, Map<string, Fitted>>();
const bodies = new WeakMap<HorseLofts, readonly Vector3[]>();

/** The horse's own surface for the lofts `h`, as points (the sculpture's trunk, neck and forelegs): a fitted plate then stands clear of it. */
export function fitTo(h: HorseLofts, surface: readonly Vector3[]): void {
  bodies.set(h, surface);
  cache.delete(h);
}

/**
 * The fitted loft round the upright axis at x = `cx`, its front toward `dir` along x, from `low` to `high` metres; below `floor` and above
 * `ceiling` the nearest fitted section carries on (under the chest, where the horse turns away).
 */
export function fitted(h: HorseLofts, cx: number, dir: 1 | -1, low: number, high: number, floor: number, ceiling: number): Fitted {
  const key = [cx, dir, low, high, floor, ceiling].join(' ');
  const known = cache.get(h)?.get(key);
  if (known !== undefined) return known;
  // The horse's surface as points, binned by height every centimetre: its body's, or else its lofts' trunk and neck.
  const bins = new Map<number, Vector3[]>();
  const add = (p: Vector3): void => {
    const k = Math.round(p.y / 0.01);
    const list = bins.get(k) ?? [];
    list.push(p);
    bins.set(k, list);
  };
  const body = bodies.get(h);
  if (body !== undefined) for (const p of body) add(p);
  else {
    for (const [loft, t0, t1] of [[h.trunk, -0.8, 0.81], [h.neck, 0, 0.6]] as const) {
      for (const t of span(t0, t1, 170)) {
        const ring = loft.ring(t);
        for (const a of span(0, 2 * Math.PI, 97).slice(0, -1)) add(ringPoint(ring, a, 0));
      }
    }
  }
  // The farthest point from the axis within 4° of the polar angle `th`, either side alike, within 1.5 cm of the height `y`.
  const radius = (y: number, th: number): number => {
    let best = 0;
    for (let k = Math.round(y / 0.01) - 1; k <= Math.round(y / 0.01) + 1; k += 1) {
      for (const p of bins.get(k) ?? []) {
        const dx = (p.x - cx) * dir;
        const dz = Math.abs(p.z);
        if (Math.abs(Math.atan2(dz, dx) - th) < 0.07) best = Math.max(best, Math.hypot(dx, dz));
      }
    }
    return best;
  };
  const fit = (y: number): [number, number, number] => {
    const fd = Math.max(radius(y, 0), radius(y, 0.05));
    const w = Math.max(radius(y, 1.5), radius(y, Math.PI / 2));
    const mid = radius(y, 0.8);
    let [lo, hi] = [1.4, 6];
    for (let i = 0; i < 30; i += 1) {
      const n = (lo + hi) / 2;
      if (polar(fd, w, n, 0.8) < mid) lo = n;
      else hi = n;
    }
    return [fd, w, (lo + hi) / 2];
  };
  const heights = span(floor, ceiling, Math.max(2, Math.round((ceiling - floor) / 0.03) + 1));
  // A height where some direction met no point takes its nearest neighbour's fit.
  const found = heights.map(fit);
  const good = found.map((f, i) => [f, i] as const).filter(([f]) => f.every((x) => Number.isFinite(x) && x > 0));
  const raw = found.map((f, i) => (good.some(([, j]) => j === i) ? f : ([...good].sort(([, a], [, b]) => Math.abs(a - i) - Math.abs(b - i))[0]?.[0] ?? [0.3, 0.25, 2])));
  // Smoothed over the neighbouring heights, so that the plate does not take up every swell of the horse.
  const smoothed = raw.map((_, i) => [0, 1, 2].map((j) => {
    const near = [raw[i - 1], raw[i], raw[i + 1]].filter((r) => r !== undefined);
    return near.reduce((sum, r) => sum + (r[j] ?? 0), 0) / near.length;
  }));
  const row = (y: number, s: readonly number[]): SectionRow => [y, s[1] ?? 0.2, s[0] ?? 0.2, s[1] ?? 0.2, 0, 0, s[2] ?? 2, 2];
  const first = smoothed[0] ?? [0.2, 0.2, 2];
  const last = smoothed[smoothed.length - 1] ?? first;
  const rows: SectionRow[] = [...(low < floor ? [row(low, first)] : []), ...heights.map((y, i) => row(y, smoothed[i] ?? first)), ...(high > ceiling ? [row(high, last)] : [])];
  const loft = along([[low, cx, low, 0], [high, cx, high, 0]], rows, new Vector3(0, 0, 1), new Vector3(dir, 0, 0));
  // Where the horse swells past the superellipse (over the shoulders, at the neck's root), by height and by angle every 0.1 rad, taken as the
  // larger of each bin and its neighbours so that the plate rises over a swell smoothly.
  const ANGLES = span(0, 1.8, 19);
  const gap = heights.map((y, i) => {
    const s = smoothed[i] ?? first;
    return ANGLES.map((th) => Math.max(0, radius(y, th) - polar(s[0] ?? 0.2, s[1] ?? 0.2, s[2] ?? 2, Math.min(th, 1.5707))));
  });
  // The largest within two bins each way, then averaged over its neighbours: a plate rises over a swell, it does not take up its shape.
  const peak = gap.map((row, i) => row.map((_, j) => Math.max(...[-2, -1, 0, 1, 2].flatMap((di) => [-2, -1, 0, 1, 2].map((dj) => gap[i + di]?.[j + dj] ?? 0)))));
  const wide = peak.map((row, i) => row.map((_, j) => {
    const near = [-1, 0, 1].flatMap((di) => [-1, 0, 1].map((dj) => peak[i + di]?.[j + dj])).filter((v) => v !== undefined);
    return near.reduce((sum, v) => sum + v, 0) / near.length;
  }));
  const deficit = (y: number, a: number): number => {
    const fi = Math.min(heights.length - 1, Math.max(0, ((y - floor) / (ceiling - floor)) * (heights.length - 1)));
    // The loft's angle is its superellipse's parameter: the bins are by the polar angle of the point it gives.
    const p = ringPoint(loft.ring(y), a, 0);
    const fj = Math.min(ANGLES.length - 1, Math.atan2(Math.abs(p.z), (p.x - cx) * dir) / 0.1);
    const [i0, j0] = [Math.floor(fi), Math.floor(fj)];
    const [di, dj] = [fi - i0, fj - j0];
    const at = (i: number, j: number): number => wide[Math.min(i, heights.length - 1)]?.[Math.min(j, ANGLES.length - 1)] ?? 0;
    return (at(i0, j0) * (1 - dj) + at(i0, j0 + 1) * dj) * (1 - di) + (at(i0 + 1, j0) * (1 - dj) + at(i0 + 1, j0 + 1) * dj) * di;
  };
  const made = { loft, deficit };
  const map = cache.get(h) ?? new Map<string, Fitted>();
  map.set(key, made);
  cache.set(h, map);
  return made;
}
