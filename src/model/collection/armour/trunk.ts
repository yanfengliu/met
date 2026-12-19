/**
 * A cuirass's measures (./torso.ts builds it from them): the breast's and back's sections, the waist, the bands and medallions, the fauld, the
 * culet and the gorget's collar; and the peascod breast of the standing armour 22973.
 */
import type { SectionRow } from './loft.js';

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
  /** The top band's lower edge level at this height, the rows under it eased up to it, and the band running on up the neck's roll under the
   * gorget's edge (23198, 151931). */
  readonly level?: number;
  /** A standing figure at the head of the middle band and a roundel at the head of the band either side of it. */
  readonly medallions?: boolean;
  /** Etched bands in a V over the breast: from the medial ridge at height share `from` up and out to column `reach` at `to`, each `half` columns
   * either side of its line. */
  readonly vees?: { readonly from: number; readonly to: number; readonly reach: number; readonly half: number };
  /** The fauld and the culet: lames and the depth of the run below the waist (no lames, no culet). */
  readonly fauld: { readonly count: number; readonly depth: number };
  /** The fauld's lower edge lifted at the front in a round arch over the fork: its half-width (radians) and its rise at the middle. */
  readonly fauldArch?: { readonly width: number; readonly rise: number };
  /** Etched bands running down the fauld, as ranges of the angle from the front (radians), in place of a band along each lame (23198). */
  readonly fauldBands?: readonly (readonly [number, number])[];
  /** A band running plumb down the fauld on each side, as its [inner, outer] |x|, and the fauld's lames' edges roped (23198, 151931). */
  readonly fauldUpright?: readonly [number, number];
  /** What shows under the fauld's arch: the mannequin's felt (by default), or mail (23198, sfma29.151.2 151931). */
  readonly under?: 'mail';
  readonly culet: { readonly count: number; readonly depth: number };
  /** Flutes over the breast, back and skirt, Maximilian fashion: their number over the half front. */
  readonly flutes?: { readonly count: number };
  /** The tilt's reinforce bolted over the left of the breast, the left shoulder and the chin (a grandguard): plain, or under a trellis of ribs. */
  readonly grandguard?: { readonly trellis: boolean };
  /** Velvet straps over the shoulders from breast to back. */
  readonly shoulderStraps: boolean;
  /** The collar: its foot on the gorget's plates, its top under the helmet's rim, and its lames; `flare` turns its top out that far, roped. */
  readonly collar: {
    readonly base: number;
    readonly top: number;
    readonly count: number;
    readonly flare?: number;
    /** How far the lames' edges drop toward the front, over the throat, at the top and at the base (none at the sides and back). */
    readonly dip?: readonly [number, number];
    /** How far they rise toward the back, at the top and at the base, to the helmet's rim rising to the nape (none at the sides and front). */
    readonly rise?: readonly [number, number];
    /** No etched band along the lames' edges. */
    readonly plain?: boolean;
    /** A rivet on each lame at each of these angles from the front. */
    readonly rivets?: readonly number[];
    /** The radius of the lames' rolled, roped edges (2.2 mm unless told). */
    readonly roll?: number;
    /** The plate under the lames standing this far off the neck throughout, so that it stays under the breastplate's top band (by default it
     * turns out under the lames, 8.5 mm at its foot). */
    readonly spread?: number;
    /** Over each shoulder a smooth plate lying on the lames from `from` to `to` (radians from the front) and from `base` to `top` up the neck,
     * its front corner raised `lift`, every edge rolled and roped; the pauldron's top lies on it. */
    readonly shoulder?: { readonly from: number; readonly to: number; readonly base: number; readonly top: number; readonly lift: number };
  };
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
