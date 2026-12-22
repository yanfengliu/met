/** A length of drapery carried on two edges. The direction at each station
 * is the outside of the material, which can turn from the figure's front,
 * over the crest of a shoulder and down the back in the same strip. */
import { shell } from './carve.js';
import type { Out } from './out.js';
import { clamp, lerp, mad, norm, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Two edges in mm, the direction of lift, the arch and the half thickness.
export type Drapery = readonly [number, number, number, number, number, number, number, number, number, number, number];

interface Folds {
  /** Distance across the cloth in [0,1] and distance along it in stations. */
  readonly fold: (u: number, s: number) => number;
  readonly shift?: (p: V3, u: number, s: number) => V3;
  readonly sides?: readonly [number, number];
  readonly density?: number;
  /** Use when the leading edge lies to the viewer’s left on a descending fold. */
  readonly reverse?: boolean;
}

export function drape(o: Out, rows: readonly Drapery[], cut: Folds): void {
  const { sides = [28, 80], density = 3 } = cut;
  const end = rows.length - 1, steps = end * (o.far ? 1 : density);
  const frames = Array.from({ length: steps + 1 }, (_, j) => {
    const s = j * end / steps;
    // A uniform cubic B-spline here, allowing a little give even at a
    // turning point. A monotone cubic made a kink in broad hanging folds.
    const i = Math.floor(s), t = s - i, q = 1 - t;
    const v = (c: number): number => {
      const at = (k: number): number => rows[clamp(i + k, 0, end)]?.[c] ?? 0;
      return (at(-1) * q ** 3 + at(0) * (4 + (3 * t - 6) * t ** 2)
        + at(1) * (4 + (3 * q - 6) * q ** 2) + at(2) * t ** 3) / 6;
    };
    const a: V3 = [v(0), v(1), v(2)], b: V3 = [v(3), v(4), v(5)];
    return { s, a, b, axis: norm([v(6), v(7), v(8)]), high: v(9), radius: v(10) };
  });
  shell(o, o.far ? sides[0] : sides[1], steps, (angle, t) => {
    const frame = frames[Math.round(t * steps)];
    if (!frame) throw new Error('Drape station missing');
    const { s, a, b, axis, high, radius } = frame;
    const u = .5 + (cut.reverse ? -.5 : .5) * Math.sin(angle), h = Math.cos(angle);
    const fade = smooth(0, 1, Math.min(s, end - s));
    const lift = high * 4 * u * (1 - u) + cut.fold(u, s);
    const p = mad(lerp(a, b, u), axis, radius * h + fade * lift);
    return cut.shift ? cut.shift(p, u, s) : p;
  });
}
