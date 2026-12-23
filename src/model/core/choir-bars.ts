/**
 * The balusters of the Valladolid choir screen (./choir-screen.ts), read off docs/research/interior-images.md #29 and #P8, the lowest tier on the first at
 * full size (213 px to the metre), the upper two on both: slender turned bars with small discs, a flared collar and gilt cups of leaves at the same heights in
 * a row, 0.173 m apart; and at ten places in each tier a stouter one under a gilt capital, with a vase and a twisted foot. Those of the lowest tier, which a
 * visitor stands beside, are turned in the round; those of the upper two, which begin 3.5 m over a visitor's eye, are cut-out shapes 1 mm thick or less,
 * shaded as round, with a second strip across for the bar alone.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { drawnOnce, Pen, tone } from '../mmw/armor-mesh.js';
import type { P2, P3, Tone } from '../mmw/armor-mesh.js';
import { sheet } from '../lib/index.js';
import { GILT, HOLLOW, IRON, RIB, WORN } from './choir-metal.js';

/** Where a tier's balusters stand and end, over the hall's floor: the foot, and the foot of the frieze they carry. */
export const TIERS: readonly (readonly [foot: number, top: number])[] = [[0.98, 4.42], [5.09, 7.72], [8.38, 10.6]];
/** The stouter balusters' places either side of the axis. */
export const MAINS: readonly number[] = [1.31, 2.5, 4.43, 5.46, 6.35];
/** The others' places on one side: in the bays between the stouter ones, evenly. The middle bay's, over the gate, are in the upper tiers alone. */
const bays: readonly (readonly [from: number, to: number, count: number])[] = [[1.31, 2.5, 6], [2.5, 4.43, 10], [4.43, 5.46, 5], [5.46, 6.35, 4]];
export const BARS: readonly number[] = bays.flatMap(([a, b, n]) => Array.from({ length: n }, (_, k) => a + ((b - a) * (k + 1)) / (n + 1)));
export const OVER_GATE: readonly number[] = Array.from({ length: 7 }, (_, k) => ((2 * k + 1) * 1.31) / 15);

/** The bar's radius, and the heights over the floor of the discs, the collar and the knops of the lowest tier. */
const BAR = 0.019;
const DISCS = [1.317, 1.622, 3.796, 4.107] as const;
const COLLAR = 2.7;
const KNOPS = [2.13, 3.28] as const;
/** The sides a bar is drawn with, and the discs and cups round it, which show their outlines two metres off. */
const [SLIM, ROUND] = [6, 8];
type Row = readonly [y: number, r: number, own: Tone];
/** #29 at full size: a knop is two cups of leaves foot to foot on a thin disc, 0.39 m from end to end, their leaves close on the bar and curled out at the lips; the gilding is left on the ribs and the lips, and the necks are dark. */
const KNOP: readonly Row[] = [
  [-0.196, 0.027, WORN], [-0.1, 0.031, WORN], [-0.057, 0.043, RIB], [-0.026, 0.022, HOLLOW], [0, 0.049, WORN], [0.026, 0.022, HOLLOW], [0.06, 0.044, RIB], [0.1, 0.03, WORN], [0.196, 0.025, WORN],
];
/** The collar between two knops, a disc between two sleeves. */
const RING: readonly Row[] = [[-0.06, 0.026, HOLLOW], [-0.024, 0.035, WORN], [0, 0.049, RIB], [0.024, 0.034, HOLLOW], [0.06, 0.02, WORN]];

/** A turned piece round the bar, `y` up it, its rows each in their own tone and dark in every other hollow between its leaves. */
function turnedPiece(pen: Pen, rows: readonly Row[], y: number, wide: number): void {
  pen.skin(ROUND, rows.length - 1, (i, j) => {
    const row = rows[j], r = (row?.[1] ?? 0) * wide;
    const a = (2 * Math.PI * i) / ROUND;
    return [r * Math.cos(a), y + (row?.[0] ?? 0), r * Math.sin(a)];
  }, true, (i, j) => {
    const own = rows[j]?.[2] ?? IRON;
    pen.use(own === WORN && i % 2 === 1 ? HOLLOW : own === WORN ? RIB : own);
    return [0, 0];
  });
}

/** A turned bar from `foot` to `top` with what of the row lies between them, `wide` times as stout. */
export function turnedBar(pen: Pen, foot: number, top: number, wide = 1): void {
  const bar = BAR * (1 + 0.6 * (wide - 1));
  pen.use(IRON).lathe([[bar, foot], [bar, top]], SLIM, 100);
  if (wide === 1) pen.lathe([[0.042, foot], [bar, foot + 0.045]], SLIM, 100);
  for (const y of DISCS) if (y - 0.02 > foot && y + 0.02 < top && (wide === 1 || y > COLLAR)) pen.lathe([[bar, y - 0.02], [0.041 * wide, y], [bar, y + 0.02]], ROUND, 100);
  if (COLLAR > foot && COLLAR < top) turnedPiece(pen, RING, COLLAR, wide);
  for (const y of KNOPS) if (y - 0.2 > foot && y + 0.2 < top) turnedPiece(pen, wide > 1 && y < COLLAR ? KNOP.slice(3) : KNOP, y, wide);
}

/** Iron twisted like a rope from `y0` to `y1`, `turns` times round, on the local axis. */
function twist(pen: Pen, y0: number, y1: number, turns: number, r: number, off: number, sides: number, steps: number): void {
  const path = Array.from({ length: steps + 1 }, (_, k): P3 => {
    const a = (2 * Math.PI * turns * k) / steps;
    const o = off * Math.min(1, 6 * Math.min(k, steps - k) / steps);
    return [o * Math.cos(a), y0 + ((y1 - y0) * k) / steps, o * Math.sin(a)];
  });
  pen.tube(path, r, sides);
}

/** The lace panel's bay, whose balusters end under its iron bar; the others go on to the frieze. */
const LACED: readonly [from: number, to: number] = [2.5, 4.43];
export const LACE_FOOT = 3.6;
const regularLow = (): BufferGeometry => drawnOnce('choir-bar', () => {
  const pen = new Pen();
  turnedBar(pen, 0.98, LACE_FOOT);
  return sheet(pen.arms());
});
/** What the lowest tier's slender balusters on one side of the axis have over the lace panel's foot: a cap under it, or the rest of the bar. */
export function barHeads(pen: Pen): void {
  const [cap, rest] = [new Pen().use(RIB), new Pen().use(IRON)];
  cap.lathe([[BAR, LACE_FOOT - 0.06], [0.04, LACE_FOOT - 0.03], [0.04, LACE_FOOT]], ROUND, 100);
  rest.lathe([[BAR, LACE_FOOT], [BAR, 4.42]], SLIM, 100);
  for (const y of DISCS) if (y > LACE_FOOT) rest.lathe([[BAR, y - 0.02], [0.041, y], [BAR, y + 0.02]], SLIM, 100);
  rest.use(WORN).lathe([[BAR, 4.35], [0.038, 4.42]], SLIM, 80);
  for (const x of BARS) pen.join(x > LACED[0] && x < LACED[1] ? cap : rest, new Matrix4().makeTranslation(x, 0, 0));
}

/** A stouter baluster of the lowest tier. */
const mainLow = (): BufferGeometry => drawnOnce('choir-post', () => {
  const pen = new Pen();
  turnedBar(pen, 1.7, 4.3, 1.34);
  pen.use(IRON).lathe([[0.058, 0.98], [0.056, 1.02], [0.036, 1.04]], ROUND, 60);
  pen.use(WORN);
  twist(pen, 1.03, 1.63, 6, 0.036, 0.012, 4, 30);
  pen.lathe([[0.034, 1.62], [0.052, 1.645], [0.034, 1.67], [0.036, 1.78], [0.058, 2.02], [0.045, 2.1]], ROUND, 80);
  // The capital.
  pen.use(GILT).lathe([[0.03, 4.26], [0.055, 4.3], [0.045, 4.33], [0.078, 4.4], [0.078, 4.42]], ROUND, 50);
  return sheet(pen.arms());
});

/** An upper baluster as a cut-out: strips across the view whose edges are shaded as a round bar's, `parts` given as [half width, height] from the foot. */
function cut(pen: Pen, own: Tone, part: readonly P2[], wave: (y: number) => number = () => 0): void {
  pen.use(own);
  let last = -1;
  for (const [w, y] of part) {
    const o = wave(y);
    const a = pen.vertex(o - w, y, 0, -0.75, 0, 0.66);
    pen.vertex(o + w, y, 0, 0.75, 0, 0.66);
    if (last >= 0) pen.quad(last, last + 1, a + 1, a);
    last = a;
  }
}
/** A disc seen from its edge. */
const rim = (pen: Pen, y: number, r: number): void => {
  const at = [[-r, 0], [0, -0.022], [r, 0], [0, 0.022]].map(([x = 0, o = 0]) => pen.vertex(x, y + o, 0.002, x / r, 0, 0.7));
  pen.quad(at[0] ?? 0, at[1] ?? 0, at[2] ?? 0, at[3] ?? 0);
};
const DARK_FLARE = tone('#1f1b17', 0.45, 0.25);

/** An upper tier's height as the second's stands; the third's are drawn in to its own. */
const HIGH = 2.63;
const upper = (pen: Pen, wide: number): void => {
  const w = (r: number): number => r * wide;
  const bar = 0.0165 * wide;
  const from = wide > 1 ? 0.68 : 0;
  cut(pen, IRON, [[bar, from], [bar, HIGH]]);
  pen.use(IRON);
  const [a, b, c, d] = [pen.vertex(0, from, -bar, -0.6, 0, -0.8), pen.vertex(0, from, bar, 0.6, 0, 0.8), pen.vertex(0, HIGH, bar, 0.6, 0, 0.8), pen.vertex(0, HIGH, -bar, -0.6, 0, -0.8)];
  pen.quad(a, b, c, d);
  for (const y of [wide > 1 ? 2.2 : 0.49, 2.1, 2.38]) rim(pen, y, w(0.03));
  cut(pen, WORN, [[w(0.015), 0.69], [w(0.036), 0.83], [w(0.03), 0.87]]);
  rim(pen, 0.9, w(0.036));
  cut(pen, DARK_FLARE, [[w(0.018), 0.96], [w(0.022), 1.12], [w(0.036), 1.22]]);
  pen.use(WORN);
  rim(pen, 1.265, w(0.044));
  rim(pen, 1.36, w(0.044));
  cut(pen, WORN, [[w(0.015), 1.58], [w(0.043), 1.7], [w(0.03), 1.73], [w(0.036), 1.76], [w(0.022), 1.9]]);
  cut(pen, wide > 1 ? GILT : IRON, [[w(0.03), 0], [w(0.03), 0.03]]);
};
const regularHigh = (): BufferGeometry => drawnOnce('choir-bar-high', () => {
  const pen = new Pen();
  upper(pen, 1);
  return sheet(pen.arms());
});
const mainHigh = (): BufferGeometry => drawnOnce('choir-post-high', () => {
  const pen = new Pen();
  upper(pen, 1.4);
  const steps = 16;
  cut(pen, WORN, Array.from({ length: steps + 1 }, (_, k): P2 => [0.027, 0.03 + (0.65 * k) / steps]), (y) => 0.014 * Math.sin((2 * Math.PI * (y - 0.03)) / 0.13));
  cut(pen, GILT, [[0.025, 2.46], [0.05, 2.5], [0.04, 2.53], [0.075, 2.6], [0.075, HIGH]]);
  return sheet(pen.arms());
});

/** Every baluster but the gate's own: its geometry, its place across the screen, and its foot and the share of its drawn height, for the upper ones. */
export function balusters(): { readonly geometry: BufferGeometry; readonly x: number; readonly y: number; readonly high: number }[] {
  return TIERS.flatMap(([foot, top], tier) => {
    const [thin, stout] = tier === 0 ? [regularLow(), mainLow()] : [regularHigh(), mainHigh()];
    const [y, high] = tier === 0 ? [0, 1] : [foot, (top - foot) / HIGH];
    const both = (places: readonly number[]): number[] => places.flatMap((x) => [-x, x]);
    const thinner = both(tier === 0 ? BARS : [...OVER_GATE, ...BARS]);
    return [...thinner.map((x) => ({ geometry: thin, x, y, high })), ...both(MAINS).map((x) => ({ geometry: stout, x, y, high }))];
  });
}
