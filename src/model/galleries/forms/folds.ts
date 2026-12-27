/**
 * How each school folds its cloth, laid along the rows and columns of the shell that carries it (./shell.ts): a fold is three or four rows or columns wide, so
 * that its crest, its flank and its hollow each have a place of their own. Worker-safe.
 */
import { clamp, mix, noise, smooth } from '../../collection/sculpture/vec.js';

/** Thin strings in U-shapes, soft wide swags, upright pleats, a toga's slant, a wet cloth's ripples, deep angular folds. */
export type Folds = 'string' | 'swag' | 'pleat' | 'toga' | 'wet' | 'gothic' | 'calm' | 'none';

export interface Laid {
  readonly rows: number;
  readonly cols: number;
  readonly warp?: (t: number, a: number) => number;
  readonly fold?: (t: number, a: number) => number;
  readonly shade?: (t: number, a: number) => number;
}

/** A crest every whole step of `x`, sharper with `k`. */
const crest = (x: number, k: number): number => (0.5 + 0.5 * Math.cos(2 * Math.PI * x)) ** k;
const TAU = 2 * Math.PI;

/**
 * The folds of a cloth whose rows run up from its hem (0) to its top (1): `legs` is the share at which the legs part, `deep` a fold's height in metres,
 * `q` how closely it is worked.
 */
export function laid(style: Folds, deep: number, legs: number, q: number, seed: number): Laid {
  const k = (seed % 61) / 6, n = (v: number): number => Math.max(6, Math.round(v * q));
  if (style === 'none' || deep === 0) return { rows: n(16), cols: n(28) };
  /** Folds that run round the body, `f` of them from hem to top, and upright ones, `u` round it; `round` is how much of the first there is at a place. */
  const both = (rows: number, cols: number, f: number, u: number, round: (t: number, a: number) => number, warp: (t: number, a: number) => number, [sharp, thin]: readonly [number, number]): Laid => {
    const at = (t: number, a: number): number => {
      const w = clamp(round(t, a), 0, 1), x = Math.abs(a) > Math.PI ? a - Math.sign(a) * TAU : a;
      // A little of each fold's own: no two run quite alike, and some run out.
      const rings = w > 0 ? crest(t * f + 0.22 * noise(x * 1.1 + k, t * 5), sharp) * (0.72 + 0.28 * noise(x * 1.6 - k, t * f * 0.5)) : 0, falls = w < 1 ? crest((x * u) / TAU + 0.28 * noise(x * 2.1 + k, t * 1.6), thin) * (0.75 + 0.25 * noise(x * 3 + k, 2.2)) : 0;
      return w * rings + (1 - w) * falls;
    };
    const ends = (t: number): number => smooth(1, 0.95, t);
    return { rows: n(rows), cols: n(cols), warp, fold: (t, a) => (at(t, a) - 0.4) * deep * ends(t), shade: (t, a) => 0.62 + 0.38 * Math.min(1, at(t, a) * 1.5) };
  };
  const wrap = (a: number): number => (Math.abs(a) > Math.PI ? a - Math.sign(a) * TAU : a), front = (a: number, edge = 1.75): number => smooth(edge, edge - 0.55, Math.abs(wrap(a)));
  /** Rows that hang in a U from the shoulders, and under the hips in one on each leg. */
  const droop = (much: number) => (t: number, a: number): number => { const b = Math.min(1.9, Math.abs(wrap(a))), on = smooth(legs + 0.1, legs - 0.14, t); return much * mix(0.075 * b * b, 0.13 * (b - 0.5) ** 2 - 0.02, on) * smooth(1, 0.82, t) * smooth(0, 0.16, t); };
  switch (style) {
    case 'string': return both(58, 34, 18, 11, (_, a) => front(a), droop(1.15), [1.2, 1.1]);
    case 'swag': return both(38, 38, 11, 12, (t, a) => front(a) * (0.35 + 0.65 * smooth(0.02, 0.3, t)), droop(1.5), [1.2, 1.2]);
    case 'toga': return both(40, 40, 11, 12, (t, a) => smooth(0.06, 0.32, t) * (0.45 + 0.55 * front(a, 2.4)), (t, a) => 0.13 * Math.sin(wrap(a) + 0.3) * smooth(1, 0.75, t) * smooth(0, 0.25, t), [1.3, 1.3]);
    case 'pleat': return both(24, 56, 7, 18, (t, a) => 0.7 * smooth(0.7, 0.95, t) * front(a), droop(0.6), [1, 1.5]);
    case 'wet': return both(34, 52, 9, 17, (t, a) => 0.7 * front(a) * smooth(0.2, 0.42, t), droop(1.5), [1, 1.3]);
    case 'gothic': return both(32, 48, 9, 13, (t, a) => front(a, 1.3) * smooth(0.42, 0.62, t) * smooth(0.98, 0.8, t), (t, a) => 0.06 * Math.abs(wrap(a)) * smooth(1, 0.8, t) * smooth(0.3, 0.5, t), [1.4, 1.9]);
    case 'calm': return both(24, 34, 6, 9, () => 0, () => 0, [1, 1.2]);
  }
}
