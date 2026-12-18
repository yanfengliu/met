/**
 * The cuirass and what hangs from it, in the figure's frame (feet on y = 0, facing +Z): breastplate with its medial ridge, armholes and dipped
 * waist, backplate with the shoulder blades' fullness, the fauld's lames at the waist, the culet behind, the gorget's collar and the plates it
 * spreads over the shoulders, the straps over them, and the mannequin's felt body where the plates leave it bare. Each takes its numbers from a
 * `Trunk`, so that a peascod, a globose fluted breast and a wasp-waisted Greenwich one are the same code with other tables.
 */
import { Vector3 } from './vec.js';

import { bump, clamp, curve, smooth, span } from './curve.js';
import { buckle, ribbon } from './fittings.js';
import { lames, plate, ringNormal, ringPoint, upright } from './loft.js';
import type { SectionRow } from './loft.js';
import { ETCHED, etched } from './sculpt.js';
import type { Sculpt } from './sculpt.js';

export interface Trunk {
  /** Sections of the breast and of the back, `[y, w, front, back, cz, cx, nf, nb, ridge]`. */
  readonly breast: readonly SectionRow[];
  readonly back: readonly SectionRow[];
  /** The hips under the fauld and culet, and the neck under the gorget. */
  readonly hips: readonly SectionRow[];
  readonly neck: readonly SectionRow[];
  /** The waist line at the side seam, how far the breast's lower edge dips at the centre, and over what share of the half front. */
  readonly waist: number;
  readonly dip: number;
  readonly dipSpan: number;
  /** The dip's exponent over that share: 1 a straight V to a point at the middle, more a rounder U (1.35 if not given). */
  readonly vee?: number;
  /** The top of the breast at the shoulder strap, and how far the neck opening drops at the centre. */
  readonly top: number;
  readonly scoop: number;
  /** Over what share of the half front the neck opening dips (0.62 if not given), and how far the top band's lower edge arches down in the middle (none if not given). */
  readonly scoopSpan?: number;
  readonly arch?: number;
  /** The side seam's angle below the armpit, and the armhole's edge as `[y, angle]` keys above it. */
  readonly seam: number;
  readonly armhole: readonly (readonly [number, number])[];
  /** How far the plate's columns draw together at the waist (1 keeps them parallel, less fans them up from it). */
  readonly fan: number;
  /** Etched bands, as ranges of the column coordinate (0 the centre line, 1 the seam and armhole), and the level above which the top is one band. */
  readonly bands: readonly (readonly [number, number])[];
  readonly yoke: number;
  /** A standing figure at the head of the middle band and a roundel at the head of the band either side of it. */
  readonly medallions?: boolean;
  /** Etched bands in a V over the breast: from the medial ridge at height share `from` up and out to column `reach` at `to`, each `half` columns
   * either side of its line. */
  readonly vees?: { readonly from: number; readonly to: number; readonly reach: number; readonly half: number };
  /** The fauld and the culet: lames and the depth of the run below the waist (no lames, no culet). */
  readonly fauld: { readonly count: number; readonly depth: number };
  /** The fauld's lower edge lifted at the front in a round arch over the fork: its half-width (radians) and its rise at the middle. */
  readonly fauldArch?: { readonly width: number; readonly rise: number };
  readonly culet: { readonly count: number; readonly depth: number };
  /** Flutes over the breast, back and skirt, Maximilian fashion: their number over the half front. */
  readonly flutes?: { readonly count: number };
  /** The tilt's reinforce bolted over the left of the breast, the left shoulder and the chin (a grandguard): plain, or under a trellis of ribs. */
  readonly grandguard?: { readonly trellis: boolean };
  /** Velvet straps over the shoulders from breast to back. */
  readonly shoulderStraps: boolean;
  /** The collar: its foot on the gorget's plates, its top under the helmet's rim, and its lames; `flare` turns its top out that far, roped. */
  readonly collar: { readonly base: number; readonly top: number; readonly count: number; readonly flare?: number };
  /** The fork of the felt body. */
  readonly fork: number;
}

/** The Italian field armour of about 1570: a peascod breast, long waisted, over narrow hips, its etched bands fanning up from the waist. */
export const PEASCOD: Trunk = {
  breast: [
    [0.955, 0.07, 0.125, 0.1, 0, 0, 1.5, 2, 0.006],
    [1.0, 0.125, 0.15, 0.1, 0, 0, 1.7, 2, 0.01],
    [1.03, 0.15, 0.162, 0.1, 0, 0, 1.85, 2, 0.012],
    [1.08, 0.163, 0.169, 0.105, 0, 0, 1.95, 2, 0.012],
    [1.14, 0.176, 0.164, 0.11, 0, 0, 2, 2, 0.011],
    [1.2, 0.18, 0.152, 0.12, 0, 0, 2.05, 2, 0.009],
    [1.26, 0.178, 0.136, 0.13, 0, 0, 2.1, 2, 0.006],
    [1.32, 0.17, 0.118, 0.125, 0, 0, 2.1, 2, 0.004],
    [1.38, 0.155, 0.1, 0.11, 0, 0, 2.1, 2, 0.002],
    [1.42, 0.135, 0.086, 0.095, 0, 0, 2, 2, 0],
  ],
  back: [
    [0.99, 0.148, 0.12, 0.1, 0, 0, 2, 2.2],
    [1.03, 0.15, 0.12, 0.098, 0, 0, 2, 2.2],
    [1.08, 0.162, 0.12, 0.104, 0, 0, 2, 2.3],
    [1.14, 0.174, 0.12, 0.114, 0, 0, 2, 2.4],
    [1.2, 0.18, 0.12, 0.128, 0, 0, 2, 2.5],
    [1.27, 0.18, 0.12, 0.14, 0, 0, 2, 2.5],
    [1.33, 0.172, 0.12, 0.138, 0, 0, 2, 2.5],
    [1.38, 0.152, 0.1, 0.118, 0, 0, 2, 2.3],
    [1.42, 0.12, 0.08, 0.09, 0, 0, 2, 2],
  ],
  hips: [
    [0.745, 0.166, 0.085, 0.116, 0, 0, 2.2, 2.5],
    [0.8, 0.18, 0.095, 0.142, 0, 0, 2.2, 2.6],
    [0.87, 0.185, 0.102, 0.15, 0, 0, 2.2, 2.6],
    [0.94, 0.172, 0.112, 0.136, 0, 0, 2.2, 2.4],
    [0.99, 0.158, 0.13, 0.112, 0, 0, 2.1, 2.3],
    [1.03, 0.15, 0.158, 0.1, 0, 0, 2, 2.2],
  ],
  neck: [
    [1.33, 0.125, 0.1, 0.11, 0, 0, 2, 2],
    [1.385, 0.098, 0.088, 0.096, 0.002, 0, 2, 2],
    [1.42, 0.086, 0.08, 0.086, 0.004, 0, 2, 2],
    [1.46, 0.08, 0.077, 0.082, 0.006, 0, 2, 2],
  ],
  // The waist's edge runs down in a straight V from the seams, 1.045 m over the sole, to a point on the medial ridge 6.5 cm below them, as in
  // the front photograph.
  waist: 1.045,
  dip: 0.065,
  dipSpan: 1,
  vee: 1,
  // A shallow neck opening, 3 cm deep across most of the front, and the top band arching 2.5 cm lower in the middle, over the roundels and the
  // figure, as in the photographs.
  top: 1.4,
  scoop: 0.03,
  scoopSpan: 0.85,
  arch: 0.025,
  seam: 1.5,
  armhole: [
    [1.18, 1.5],
    [1.205, 1.33],
    [1.22, 1.12],
    [1.25, 0.97],
    [1.28, 0.88],
    [1.325, 0.87],
    [1.35, 0.88],
    [1.4, 1.06],
  ],
  fan: 0.42,
  // A middle band of 3.5 cm and four of 3 cm each side at the chest, 1.2 cm apart, fanning up from the waist: two-thirds of the plate etched,
  // as in the photographs; over them a top band of 4 cm along the neck, a figure at the head of the middle band and a roundel either side.
  bands: [
    [0, 0.075],
    [0.125, 0.25],
    [0.3, 0.425],
    [0.475, 0.6],
    [0.65, 0.775],
  ],
  yoke: 0.84,
  medallions: true,
  fauld: { count: 2, depth: 0.046 },
  // The Field and Tilt armour's fauld, arched over the fork to just under the breastplate's point (DP-13125-002).
  fauldArch: { width: 0.55, rise: 0.035 },
  culet: { count: 0, depth: 0 },
  shoulderStraps: true,
  collar: { base: 1.385, top: 1.452, count: 5 },
  fork: 0.745,
};

const tri = (x: number, a: number, b: number, c: number): number => (x <= a || x >= c ? 0 : x < b ? (x - a) / (b - a) : (c - x) / (c - b));
const COLUMNS = [0, 0.038, 0.075, 0.1, 0.125, 0.19, 0.25, 0.3, 0.36, 0.425, 0.475, 0.54, 0.6, 0.65, 0.71, 0.775, 0.8, 0.87, 0.94, 1];
/** The breast's rows for a top band from `yoke`: one under it, where the bands below stop, and one where the middle band's figure starts. */
const breastRows = (yoke: number): number[] => [...new Set([0, 0.045, 0.09, 0.2, 0.33, 0.46, 0.58, 0.65, 0.69, 0.74, 0.79, yoke - 0.02, yoke, 0.94, 0.97, 1])].filter((v) => v <= yoke - 0.02 || v >= yoke).sort((a, b) => a - b);
const mirrorList = (half: readonly number[]): number[] => [...half.slice(1).map((u) => -u).reverse(), ...half];
/** Column `c` at height share `v`: drawn toward the centre at the waist, except the edge column, which keeps the seam. */
const fanned = (k: Trunk, c: number, v: number): number => c * (1 - (1 - Math.abs(c)) * (1 - k.fan) * (1 - v));
/** How far the waist's edge dips at share `u` of the half front (0 the centre, 1 the seam). */
const dipAt = (k: Trunk, u: number): number => k.dip * Math.max(0, 1 - Math.abs(u) / k.dipSpan) ** (k.vee ?? 1.35);

/** The breastplate: rows from the dipped waist to the neck, columns from seam to seam through the armholes. */
export function breastplate(sc: Sculpt, k: Trunk, off = 0.005): void {
  const loft = upright(k.breast);
  const edge = curve([[k.waist, k.seam], ...k.armhole]);
  const bottom = (u: number): number => k.waist - dipAt(k, u);
  const top = (u: number): number => k.top - k.scoop * smooth(1 - Math.abs(u) / (k.scoopSpan ?? 0.62));
  // The top band's lower edge drawn down in the middle; the rows under it follow, fading out toward the waist, and its upper edge stays under
  // the neck's roll.
  const arch = (u: number, v: number): number =>
    (k.arch ?? 0) * smooth(1 - Math.abs(u) / 0.42) * (v <= k.yoke ? smooth((v - 0.45) / (k.yoke - 0.45)) : smooth((0.94 - v) / (0.94 - k.yoke)));
  const flutes = k.flutes;
  // One plate from seam to seam, so that the bands down the middle run unbroken over the medial ridge; columns close either side of the
  // ridge keep its keel crisp.
  const warp = (v: number, c: number): readonly [number, number] => {
    const u = fanned(k, c, v);
    const y = bottom(u) + (top(u) - bottom(u)) * v - arch(u, v);
    return [y, u * edge(y)];
  };
  // A bold turned roll at the armholes, a lighter one at the neck, and a flange turned out at the waist.
  const offAt = (v: number, c: number): number => off + 0.008 * tri(Math.abs(c), 0.87, 0.94, 1.001) + 0.005 * tri(v, 0.94, 0.97, 1.001) + 0.007 * tri(v, -0.001, 0.045, 0.09);
  plate(sc, {
    loft,
    ts: breastRows(k.yoke),
    as: mirrorList([0, 0.012, ...COLUMNS.slice(1)]),
    warp,
    off: offAt,
    role: (v, c) => {
      const a = Math.abs(c);
      if (a > 0.87 || v > 0.94 || v < 0.09 || k.bands.length === 0) return undefined;
      if (v > k.yoke) return etched('top');
      // The bands fan up from the waist and stop short of the band along the top, which crosses them; at the head of the middle band a
      // standing figure, and a roundel at the head of the band either side of it.
      if (v > k.yoke - 0.02) return undefined;
      const band = k.bands.findIndex(([lo, hi]) => a > lo && a < hi);
      if (band < 0 && !(k.medallions === true && v > 0.69 && a > 0.075 && a < 0.36)) return undefined;
      const side = c < 0 ? 'left' : 'right';
      // The roundels, about 4 cm across, over the head of the first band beside the figure and the plain strips either side of it.
      if (k.medallions === true && v > 0.69 && a > 0.075 && a < 0.36) return etched(`roundel ${side}`, 'roundel');
      if (band === 0) return k.medallions === true && v > 0.65 ? etched('figure', 'figure') : etched('middle');
      return etched(`band ${String(band)} ${side}`);
    },
    ...(flutes === undefined ? {} : { flutes: (_v: number, c: number) => 50 + Math.abs(c) * flutes.count }),
    edge: 0.006,
    edges: 'selr',
    roll: 0.0028,
    roped: 260,
    farRows: 5,
    farColumns: 9,
  });
  const vees = k.vees;
  if (vees !== undefined && !sc.far) {
    // Each arm of the V a strip laid a hair proud of the plate along its line, so that the band runs straight across the plate's grid.
    for (const side of [-1, 1]) {
      const at = (s: number, w: number): readonly [number, number] => [vees.from + (vees.to - vees.from) * s, side * (vees.reach * s + vees.half * w * (s < 0.08 ? s / 0.08 : 1))];
      plate(sc, {
        loft,
        ts: span(0, 1, 15),
        as: [-1, 0, 1],
        warp: (s, w) => {
          const [v, c] = at(s, w);
          return warp(v, c);
        },
        off: (s, w) => {
          const [v, c] = at(s, w);
          return offAt(v, c) + 0.0009;
        },
        role: () => etched(`vee ${String(side)}`),
        edge: 0,
        farRows: 2,
        farColumns: 2,
      });
    }
  }
}

/** The backplate: from the waist to the nape between the side seams, full over the shoulder blades, hollow down the spine and drawn in at the waist. */
export function backplate(sc: Sculpt, k: Trunk, off = 0.002): void {
  const loft = upright(k.back);
  const half = Math.PI - (k.seam - 0.1);
  const cs = mirrorList([0, 0.026, 0.05, 0.19, 0.33, 0.39, 0.48, 0.58, 0.64, 0.72, 0.8, 0.88, 0.95, 1]);
  const armpit = k.armhole[0]?.[0] ?? 1.2;
  const edge = curve([[k.waist, half], ...k.armhole.map(([y, a]) => [y + 0.005, Math.PI - a - 0.1 * clamp((y - armpit - 0.02) / 0.1)] as const)]);
  // The band along the top, 25 mm, and a fillet under it where the bands rising from the waist stop.
  const tall = k.top - k.waist + 0.015;
  const yokeLow = 0.93 - 0.025 / tall;
  const fillet = yokeLow - 0.006 / tall;
  const vs = [0, 0.05, 0.1, 0.22, 0.36, 0.5, 0.63, 0.75, Math.min(0.85, fillet - 0.02), fillet, yokeLow, 0.93, 0.965, 1];
  const top = (u: number): number => k.top + 0.012 - 0.012 * smooth(1 - Math.abs(u) / 0.6);
  const flutes = k.flutes;
  plate(sc, {
    loft,
    ts: vs,
    as: cs,
    warp: (v, c) => {
      const u = fanned(k, c, v);
      const y = k.waist - 0.015 + (top(u) - k.waist + 0.015) * v;
      return [y, Math.PI + u * Math.min(half, edge(y))];
    },
    off: (v, c) =>
      off +
      0.006 * tri(Math.abs(c), 0.88, 0.95, 1.001) +
      0.006 * tri(v, 0.93, 0.965, 1.001) +
      0.007 * tri(v, -0.001, 0.05, 0.1) +
      // The shoulder blades either side of the spine's hollow.
      0.012 * bump(Math.abs(c), 0.42, 0.34) * bump(v, 0.66, 0.3) -
      0.008 * smooth(1 - Math.abs(c) / 0.19) * smooth(v / 0.3),
    role: (v, c) => {
      const a = Math.abs(c);
      if (a > 0.88 || v > 0.93 || v < 0.1 || k.bands.length === 0) return undefined;
      if (v > yokeLow) return ETCHED;
      return v < fillet && (a < 0.026 || (a > 0.33 && a < 0.39) || (a > 0.58 && a < 0.64) || (a > 0.8 && k.bands.length > 1)) ? ETCHED : undefined;
    },
    ...(flutes === undefined ? {} : { flutes: (_v: number, c: number) => 50 + c * flutes.count }),
    edge: 0.005,
    farRows: 5,
    farColumns: 7,
  });
}

/** The fauld at the front of the waist, following the breast's dipped edge, and the culet behind: lames hanging from the cuirass's waist flange. */
export function fauld(sc: Sculpt, k: Trunk): void {
  const loft = upright(k.hips);
  const flutes = k.flutes;
  const banded = { ...(k.bands.length > 0 ? { border: { share: 0.7, role: ETCHED } } : {}), ...(flutes === undefined ? {} : { flutes: (_t: number, a: number) => 50 + (a / k.seam) * flutes.count }) };
  if (k.fauld.count > 0) {
    const reach = k.seam - 0.06;
    // The arch: each row lifted in proportion to its depth in the fauld, so that the lames narrow toward the middle over the fork.
    const arch = k.fauldArch;
    const from = k.waist - 0.004;
    const lift = (t: number, a: number): number =>
      arch === undefined ? 0 : arch.rise * Math.max(0, 1 - (a / arch.width) ** 2) * Math.min(1, Math.max(0, (from - t) / (from - (k.waist - k.fauld.depth))));
    lames(sc, {
      loft,
      as: span(-reach, reach, 14),
      warp: (t, a) => [t - dipAt(k, a / k.seam) + lift(t, a), a],
      from: k.waist - 0.004,
      to: k.waist - k.fauld.depth,
      count: k.fauld.count,
      base: 0.004,
      step: 0.006,
      ...banded,
      edges: '',
      farColumns: 7,
    });
  }
  if (k.culet.count > 0) {
    lames(sc, { loft, as: span(k.seam - 0.02, 2 * Math.PI - k.seam + 0.02, 12), from: k.waist - 0.012, to: k.waist - k.culet.depth, count: k.culet.count, base: 0.001, step: 0.006, ...banded, edges: '', farColumns: 6 });
  }
}

/** The fauld's lower edge at the angle `a` from the front: where a tasset's straps hang from. */
export function fauldEdge(k: Trunk, a: number): number {
  return k.waist - k.fauld.depth - dipAt(k, a / k.seam);
}

/**
 * The gorget: the collar's lames up the neck into the helmet's rim, and under them the plate that spreads over the collar bones and the top of
 * the back, which the cuirass and its straps lie on.
 */
export function gorget(sc: Sculpt, k: Trunk): void {
  const loft = upright(k.neck);
  const as = span(0, 2 * Math.PI, 20).slice(0, -1);
  const band = k.bands.length > 0 ? { border: { share: 0.6, role: ETCHED } } : {};
  const low = k.collar.base;
  // The spreading plate first, then the collar over it.
  plate(sc, {
    loft,
    ts: [low - 0.055, low - 0.025, low, low + 0.012],
    as,
    wrap: true,
    off: (t) => 0.003 + 0.5 * Math.max(0, low - t) * 0.2,
    role: (t) => (k.bands.length > 0 && t > low - 0.012 ? ETCHED : undefined),
    edge: 0.004,
    edges: 'e',
    farColumns: 8,
  });
  // Each lame etched along its exposed part, its proud edge turned and roped.
  const flare = k.collar.flare ?? 0;
  if (flare === 0) {
    lames(sc, { loft, as, wrap: true, from: low, to: k.collar.top, count: k.collar.count, base: 0.004, step: 0.004, proud: 'from', edges: k.bands.length > 0 ? 's' : '', roll: 0.0022, roped: 320, ...band, farColumns: 8 });
    return;
  }
  // A standing collar turned out toward its top, its top edge rolled and roped.
  const rise = (t: number): number => flare * Math.max(0, (t - low) / (k.collar.top - low)) ** 2.2;
  // It reads as one standing plate, etched in a band 2.6 cm deep along its rim (DT271706).
  lames(sc, { loft, as, wrap: true, from: low, to: k.collar.top, count: k.collar.count, base: (t) => 0.004 + rise(t), step: 0.004, proud: 'from', edges: k.bands.length > 0 ? 's' : '', roll: 0.0022, roped: 320, role: (t) => (t > k.collar.top - 0.026 ? ETCHED : undefined), farColumns: 8 });
  if (!sc.far) {
    const top = loft.ring(k.collar.top);
    const rim = [...as, 2 * Math.PI].map((a) => ringPoint(top, a, 0.004 + flare + 0.0035));
    sc.tube(rim, rim.map(() => 0.0035), 6);
  }
}

/**
 * The straps over the shoulders, as the photographs show them: red velvet from the backplate over the shoulder beside the collar and down
 * through a buckle, the end hanging on the breast toward the middle; and from the buckle a narrow thong lying out over the pauldron.
 */
export function shoulderStraps(sc: Sculpt, k: Trunk): void {
  if (!k.shoulderStraps) return;
  const breast = upright(k.breast);
  const back = upright(k.back);
  // The point of the breast's surface at height y, x from the middle, `off` proud.
  const onBreast = (y: number, x: number, off: number): Vector3 => {
    const ring = breast.ring(y);
    return ringPoint(ring, Math.sign(x) * Math.asin(Math.min(1, (Math.abs(x) / ring.w) ** (ring.nf / 2))), off);
  };
  // The breast's outward direction at height y, x from the middle.
  const breastNormal = (y: number, x: number): Vector3 => {
    const ring = breast.ring(y);
    return ringNormal(ring, Math.sign(x) * Math.asin(Math.min(1, (Math.abs(x) / ring.w) ** (ring.nf / 2))));
  };
  for (const side of [1, -1]) {
    const rear = ringPoint(back.ring(k.top - 0.04), Math.PI - side * 0.8, 0.014);
    const over = new Vector3(side * 0.134, k.top + 0.021, -0.03);
    const crest = new Vector3(side * 0.131, k.top + 0.02, 0.02);
    // Down the breast from the buckle, lying on the plate all the way to its end, 7 cm below: its points and their normals from the surface.
    const shares = [0, 0.25, 0.5, 0.75, 0.92, 1];
    const lying = shares.map((s) => [k.top - 0.012 - 0.066 * s, side * (0.112 - 0.026 * s), 0.0155 - 0.004 * s] as const);
    const down = lying.map(([y, x, off]) => onBreast(y, x, off));
    const normals = lying.map(([y, x]) => breastNormal(y, x));
    const buckled = down[0] ?? crest;
    const forward = normals[0] ?? new Vector3(0, 0.35, 1).normalize();
    ribbon(
      sc,
      [rear, over, crest, ...down],
      [new Vector3(0, 0.4, -1).normalize(), new Vector3(side * 0.3, 1, -0.2).normalize(), new Vector3(side * 0.2, 0.8, 0.6).normalize(), ...normals],
      [0.026, 0.026, 0.026, 0.026, 0.026, 0.026, 0.026, 0.024, 0.017],
      'strap',
      0.0038,
    );
    buckle(sc, buckled.clone().addScaledVector(forward, 0.0045), forward, 0.03, new Vector3().subVectors(crest, buckled), 'steel');
    // The thong from the buckle: rising a little, then arching out over the pauldron and drooping at its end, 14 cm out on the right,
    // shorter and lower on the left; 6 mm wide and 3.5 mm through.
    const from = crest.clone().add(new Vector3(side * 0.006, -0.002, 0.014));
    const bend = new Vector3(side * 0.2, k.top + 0.034, 0.04);
    const to = side > 0 ? new Vector3(side * 0.265, k.top - 0.012, 0.045) : new Vector3(side * 0.3, k.top - 0.04, 0.036);
    const arc = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1].map((s) =>
      from
        .clone()
        .multiplyScalar((1 - s) * (1 - s))
        .addScaledVector(bend, 2 * s * (1 - s))
        .addScaledVector(to, s * s),
    );
    const lie = new Vector3(side * 0.25, 0.8, 0.55).normalize();
    ribbon(sc, arc, lie, [0.0075, 0.0072, 0.007, 0.0068, 0.0066, 0.0064, 0.0062, 0.005], 'strap', 0.0035);
  }
}

/**
 * The grandguard: one great plate bolted over the left of the breast and the left shoulder, rising to the chin, its lower edge climbing toward
 * the arm. Plain, or laid with a trellis of ribs over an etched ground.
 */
export function grandguard(sc: Sculpt, k: Trunk): void {
  const g = k.grandguard;
  if (g === undefined) return;
  // Its own surface: centred toward the left shoulder, standing a finger off the breast and clear of the pauldron.
  const loft = upright([
    [1.06, 0.2, 0.186, 0.12, 0, 0.03, 2.2, 2],
    [1.2, 0.25, 0.176, 0.13, 0, 0.05, 2.3, 2],
    [1.33, 0.285, 0.152, 0.135, 0, 0.056, 2.3, 2],
    [1.42, 0.24, 0.13, 0.125, 0, 0.05, 2.2, 2],
    [1.5, 0.16, 0.146, 0.1, 0, 0.02, 2, 2],
  ]);
  const a0 = -0.4;
  const a1 = 1.95;
  const bottom = (u: number): number => 1.075 + 0.15 * smooth((u - 0.45) / 0.55);
  const top = (u: number): number => 1.44 + 0.065 * bump(u, 0.17, 0.2) - 0.03 * smooth((u - 0.5) / 0.3);
  const at = (u: number, v: number): readonly [number, number] => [bottom(u) + (top(u) - bottom(u)) * v, a0 + u * (a1 - a0)];
  const us = [0, 0.04, 0.1, 0.17, 0.25, 0.33, 0.42, 0.52, 0.62, 0.72, 0.82, 0.9, 0.96, 1];
  const vs = [0, 0.05, 0.12, 0.25, 0.4, 0.55, 0.7, 0.84, 0.94, 1];
  plate(sc, {
    loft,
    ts: vs,
    as: us,
    warp: (v, u) => at(u, v),
    off: 0.002,
    role: (v, u) => (g.trellis && u > 0.04 && u < 0.96 && v > 0.05 && v < 0.94 ? ETCHED : undefined),
    edge: 0.008,
    roll: 0.004,
    farRows: 4,
    farColumns: 6,
  });
  if (sc.far) return;
  const point = (u: number, v: number, off: number): Vector3 => {
    const [y, a] = at(u, v);
    return ringPoint(loft.ring(y), a, off);
  };
  if (g.trellis) {
    // Ribs crossing in diamonds.
    for (const way of [1, -1]) {
      for (let k2 = -4; k2 <= 9; k2++) {
        const line: Vector3[] = [];
        for (const v of span(0.03, 0.97, 9)) {
          const u = k2 * 0.125 + way * (v - 0.5) * 0.55 + 0.19;
          if (u > 0.03 && u < 0.97) line.push(point(u, v, 0.0045));
        }
        if (line.length >= 2) ribbon(sc, line, new Vector3(0.45, 0.1, 1).normalize(), 0.011, 'steel');
      }
    }
  }
  // The bolts that hold it.
  sc.as('gilt', () => {
    for (const [u, v] of [
      [0.2, 0.3],
      [0.34, 0.62],
      [0.58, 0.5],
    ] as const) {
      sc.stud(point(u, v, 0.004), new Vector3(0.4, 0.1, 1).normalize(), 0.008, 0.005, 6);
    }
  });
}
