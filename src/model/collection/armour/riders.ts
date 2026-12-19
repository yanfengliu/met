/** The suits and colours of the mounted armours' riders (./mounted.ts MOUNTED): the German suit of the Freyberg armour (22874) and the Milanese. */
import { ITALIAN_ARM } from './arm.js';
import type { ArmStyle } from './arm.js';
import type { Suit } from './figure.js';
import { ITALIAN_HELM } from './helmet.js';
import type { Helm } from './helmet.js';
import { ITALIAN_LEG } from './leg.js';
import type { LegStyle } from './leg.js';
import type { Palette } from './sculpt.js';
import { PEASCOD } from './trunk.js';
import type { Trunk } from './trunk.js';

/** A globose breast of the 1530s and 40s: full at mid chest, the waist level, a fauld of three lames and a culet; Lochner's (35739) as it is. */
const GLOBOSE_PLAIN: Trunk = {
  ...PEASCOD,
  breast: [
    // A medial ridge from the waist to the neck, sharpest over the belly (172895).
    [0.99, 0.12, 0.125, 0.1, 0, 0, 2, 2, 0.009],
    [1.03, 0.134, 0.146, 0.1, 0, 0, 2, 2, 0.012],
    [1.08, 0.15, 0.17, 0.105, 0, 0, 2.05, 2, 0.013],
    [1.14, 0.164, 0.184, 0.11, 0, 0, 2.1, 2, 0.012],
    [1.2, 0.173, 0.18, 0.12, 0, 0, 2.1, 2, 0.01],
    [1.26, 0.176, 0.158, 0.13, 0, 0, 2.1, 2, 0.008],
    [1.32, 0.17, 0.126, 0.125, 0, 0, 2.1, 2, 0.006],
    [1.38, 0.155, 0.098, 0.11, 0, 0, 2.1, 2, 0.004],
    [1.42, 0.12, 0.08, 0.095, 0, 0, 2, 2, 0.002],
  ],
  dip: 0.015,
  fan: 1,
  bands: [[0.8, 0.87]],
  yoke: 1,
  medallions: false,
  fauld: { count: 5, depth: 0.1 },
  culet: { count: 2, depth: 0.06 },
  shoulderStraps: false,
  // The high collar standing round the neck, flaring out 3 cm at its roped top (172895).
  collar: { base: 1.35, top: 1.466, count: 2, flare: 0.03 },
};
/** No medallions: two etched bands in a V from the armpits to the waist (DT271706). */
const GLOBOSE: Trunk = { ...GLOBOSE_PLAIN, vees: { from: 0.12, to: 0.86, reach: 0.8, half: 0.055 } };

/** A rounded German close helmet: a low comb, slanting breaths either side of the prow, no etching. */
/**
 * A rounded German close helmet (172895): the visor drawn out into a sharp prow 4 cm before the brow, its sight a long slit over it, slanting
 * breaths either side, a low roped comb.
 */
const GERMAN_HELM: Helm = {
  ...ITALIAN_HELM,
  // The sight 4 cm higher than the Italian helmet's (43% down from the crown in 172895, the nod included), and under it the visor's upper face
  // sloping forward to the prow's edge 5 cm lower, the lower face falling back to the chin.
  skull: [
    [1.43, 0.075, 0.085, 0.086, 1.9, 0],
    [1.455, 0.075, 0.095, 0.087, 1.75, 0.001],
    [1.48, 0.077, 0.108, 0.091, 1.5, 0.003],
    [1.51, 0.083, 0.124, 0.099, 1.22, 0.005],
    [1.54, 0.092, 0.143, 0.109, 1.04, 0.007],
    [1.565, 0.1, 0.162, 0.117, 0.95, 0.008],
    [1.587, 0.106, 0.177, 0.123, 0.9, 0.009],
    [1.605, 0.11, 0.183, 0.128, 0.88, 0.009],
    [1.62, 0.112, 0.16, 0.13, 1.0, 0.006],
    [1.635, 0.114, 0.142, 0.133, 1.4, 0.003],
    [1.66, 0.115, 0.136, 0.134, 1.8, 0.001],
    [1.685, 0.11, 0.124, 0.13, 1.95, 0],
    [1.706, 0.097, 0.106, 0.117, 2, 0],
    [1.722, 0.078, 0.083, 0.096, 2, 0],
    [1.734, 0.05, 0.052, 0.062, 2, 0],
    [1.741, 0.006, 0.006, 0.007, 2, 0],
  ],
  sight: 1.635,
  pivot: [1.642, 1.36],
  comb: [
    [0, 0.002],
    [0.3, 0.012],
    [0.7, 0.01],
    [1, 0.002],
  ],
  breaths: 'slant',
  banded: false,
};

// Large pauldrons, their main plates reaching well over the chest; a fan on the outside of each couter; fingered gauntlets with flared cuffs (172895).
const GERMAN_ARM: ArmStyle = { pauldron: { size: 1.02, down: 4, front: 1.35, back: 0.85, flat: 0.022, round: 0.65 }, couter: { size: 1.15, wing: 0.012, fan: 1.25 }, cuff: { flare: 0.012, point: 0.03 }, mitten: false, banded: false, edged: true, rivets: true, under: 'mail' };
const GERMAN_LEG: LegStyle = { tasset: { kind: 'lames', count: 5, length: 0.27, swell: 1 }, wing: 0.03, toe: 'bear', banded: false, straps: true, rivets: true, spurs: true };
export const GERMAN: Suit = { trunk: GLOBOSE, helm: GERMAN_HELM, leftArm: GERMAN_ARM, rightArm: GERMAN_ARM, legs: GERMAN_LEG };

/**
 * Kunz Lochner's armour of 1548, the rider of 35739 (23198; sfma29.151.2 151931 and 157946, DP272451, DT271714): a full breast under one broad
 * etched band down its middle and a narrow band by each armhole, a fauld arched over the fork, tall standing flanges on the pauldrons, fans at the
 * couters, bands down the legs, and a close helmet with a tall roped comb and round breaths on its right.
 */
const LOCHNER_TRUNK: Trunk = {
  ...GLOBOSE_PLAIN,
  // The middle band 7 cm across drawn as three bands side by side, each of 22973's width, so that its ornament keeps that scale.
  bands: [
    [0, 0.055],
    [0.055, 0.16],
    [0.8, 0.87],
  ],
  yoke: 0.9,
  medallions: false,
  // Short waisted: the lower edge a straight V from the side seams, 1.12 m up, to a point on the ridge 7 cm lower; under it a skirt of five lames
  // 19 cm deep at the sides, arched 12 cm over the fork, etched in four bands running down it (the front photograph).
  waist: 1.12,
  dip: 0.07,
  dipSpan: 1,
  vee: 1,
  hips: [
    [0.745, 0.17, 0.11, 0.12, 0, 0, 2.2, 2.5],
    [0.8, 0.183, 0.13, 0.145, 0, 0, 2.2, 2.6],
    [0.87, 0.19, 0.15, 0.152, 0, 0, 2.2, 2.6],
    [0.94, 0.186, 0.165, 0.14, 0, 0, 2.2, 2.4],
    [1.0, 0.174, 0.172, 0.118, 0, 0, 2.1, 2.3],
    [1.06, 0.162, 0.176, 0.106, 0, 0, 2.05, 2.2],
    [1.13, 0.16, 0.182, 0.11, 0, 0, 2.05, 2.2],
  ],
  fauld: { count: 5, depth: 0.19 },
  fauldArch: { width: 0.28, rise: 0.12 },
  // The bands framing the arch, and on each side one running plumb from the waist down the fauld and on down the tasset under it, 11.9 to
  // 15 cm out (151931, at the waist, where the photograph's middle is its own); the lames' edges roped.
  fauldBands: [[0.3, 0.43]],
  fauldUpright: [0.119, 0.15],
  under: 'mail',
  culet: { count: 2, depth: 0.06 },
  // The gorget low and flaring into the shoulders: four roped lames under the helmet's rim, their edges at the sides 1.43 to 1.469 m up and
  // 15 to 10.2 cm out, dropping 3.1 to 1.4 cm over the throat (the front photograph, 151931, at 0.36 mm a pixel, taken into the figure's frame);
  // in front no further out than the breastplate under it.
  neck: [
    [1.36, 0.165, 0.104, 0.125, 0, 0, 2, 2],
    [1.4, 0.158, 0.095, 0.12, 0.002, 0, 2, 2],
    [1.43, 0.1498, 0.09, 0.115, 0.003, 0, 2, 2],
    [1.443, 0.13, 0.087, 0.106, 0.004, 0, 2, 2],
    [1.456, 0.116, 0.084, 0.098, 0.005, 0, 2, 2],
    [1.469, 0.102, 0.081, 0.09, 0.006, 0, 2, 2],
    [1.482, 0.09, 0.079, 0.085, 0.006, 0, 2, 2],
    [1.5, 0.082, 0.077, 0.082, 0.006, 0, 2, 2],
  ],
  // Behind, the lames rise with the helmet's rim to the nape: the top lame's edge 1.50 m up there (157946), 5.3 cm over its height at the sides.
  // Over each shoulder a smooth plate lies on them, which the pauldron's top lies on: from the front the lames end at its edge, 6.5 cm out at the
  // top lame to 10 cm at the lowest (151931), from behind at 9.3 cm (157946); a rivet on each lame by those edges.
  collar: { base: 1.43, top: 1.482, count: 4, dip: [0.0086, 0.0314], rise: [0.053, 0], plain: true, rivets: [-2.2, -0.55, 0.55, 2.2], roll: 0.0032, spread: 0.0012, shoulder: { from: 0.7, to: 2.0, base: 1.425, top: 1.456, lift: 0.02 } },
  // The breastplate's top under the gorget's lowest lame, 1.41 m at the middle, so that its top band runs under that lame's roped edge; the
  // band's lower edge level across the chest 1.346 m up (151931, at 0.32 mm a pixel), 1.366 in the figure's frame.
  top: 1.425,
  level: 1.366,
  scoop: 0.015,
};
const LOCHNER_HELM: Helm = {
  ...GERMAN_HELM,
  // Measured on the front photograph at 1 mm a pixel: 21.5 cm across at the sight, the skull narrowing steadily from there to the crown, an egg;
  // the visor's halves closing from the sight to the chin in a V, the chin 29 cm under the comb's top; the prow standing furthest forward just
  // under the sight (DT271714).
  skull: [
    [1.455, 0.068, 0.082, 0.08, 1.9, 0],
    [1.48, 0.068, 0.088, 0.081, 1.75, 0.001],
    [1.5, 0.07, 0.1, 0.085, 1.5, 0.003],
    [1.525, 0.076, 0.118, 0.092, 1.22, 0.005],
    [1.55, 0.083, 0.136, 0.1, 1.04, 0.007],
    [1.572, 0.089, 0.152, 0.107, 0.95, 0.008],
    [1.592, 0.094, 0.164, 0.112, 0.9, 0.009],
    // The beak: the visor's top edge at the sight is the helmet's furthest forward; over the slit the visor's upper plate starts a centimetre
    // behind it, its keel running straight back from there to its point at the comb (DT271714, by eye).
    [1.6165, 0.0975, 0.171, 0.1155, 0.88, 0.009],
    [1.6235, 0.0985, 0.163, 0.1165, 0.95, 0.008],
    [1.64, 0.1, 0.152, 0.118, 1.1, 0.007],
    [1.66, 0.0965, 0.138, 0.1135, 1.3, 0.006],
    [1.68, 0.088, 0.124, 0.104, 1.6, 0.005],
    [1.703, 0.076, 0.105, 0.09, 2, 0.002],
    [1.722, 0.06, 0.081, 0.071, 2, 0],
    [1.736, 0.042, 0.057, 0.05, 2, 0],
    [1.744, 0.025, 0.034, 0.03, 2, 0],
    [1.748, 0.005, 0.006, 0.006, 2, 0],
  ],
  crown: 1.748,
  sight: 1.62,
  chin: 1.488,
  chinRise: [0.05, 1.3],
  foot: 1.5,
  // The pivots' rosettes level with the upper plate's ends, 1.62 m over the sole in the front photograph.
  pivot: [1.645, 1.36],
  // The comb tall and roped from the upper plate's point (1.678 m over the sole in 151931), rising steeply behind it to 3.5 cm over the
  // crown, and ending at the plume holder's top behind (1.60 m in 157946).
  comb: [
    [0.325, 0],
    [0.335, 0.012],
    [0.35, 0.022],
    [0.375, 0.029],
    [0.41, 0.033],
    [0.455, 0.035],
    [0.5, 0.034],
    [0.55, 0.03],
    [0.6, 0.022],
    [0.65, 0.012],
    [0.686, 0.004],
  ],
  combWidth: 0.011,
  breaths: 'none',
  banded: true,
  // The visor's upper plate as the front photograph shows it, x from the keel and heights at 1.75 m (sfma29.151.2 151931, averaged over the
  // keel's two sides): its point at the comb 1.678 m over the sole, its edge falling steeply 2 cm either side and then gently to 1.628 m by
  // the pivots; a band of 1 cm along the sight, 1.1 cm down the keel and 1.2 cm under the edge; a hole 5.6 cm either side of the keel.
  upper: {
    edge: [
      [0, 1.7046],
      [0.0204, 1.6852],
      [0.0408, 1.677],
      [0.0611, 1.6689],
      [0.0815, 1.6617],
      [0.0998, 1.6541],
    ],
    bands: [0.0102, 0.0112, 0.0122],
    holes: [0.057, 1.6501, 0.0028],
  },
  // The visor's cheeks plain: its bands run only along its edges and down its keel (151931).
  plainCheeks: true,
  // The rope along the comb's crest 4 mm across (151931).
  combRope: 0.002,
  // The skull plain but for two etched cartouches slanting down and out in front, 1 cm wide; the visor's left cheek with an oval medallion,
  // its right with eleven breaths in a staggered cluster, one large; behind, a row of studs and two large ones over the neck rope, and the
  // plume holder down the middle (151931 with the head's turn of about 7 degrees taken out, and 157946; heights in the figure's frame).
  deco: {
    cartouches: [
      [0.0352, 1.7229, 0.0744, 1.6812, 0.01],
      [-0.0352, 1.7229, -0.0744, 1.6812, 0.01],
    ],
    medallion: [0.45, 0.56, 0.05, 0.051, -0.15],
    breaths: [
      [0.8, -0.525, 0.0022],
      [0.688, -0.596, 0.0022],
      [0.634, -0.467, 0.0022],
      [0.569, -0.655, 0.0022],
      [0.517, -0.541, 0.0022],
      [0.448, -0.72, 0.0022],
      [0.396, -0.604, 0.0022],
      [0.473, -0.375, 0.0022],
      [0.581, -0.279, 0.0046],
      [0.345, -0.258, 0.0022],
      [0.24, -0.523, 0.0022],
    ],
    studs: [
      [0.0316, 1.5752, 0.0029],
      [-0.0316, 1.5752, 0.0029],
      [0.0611, 1.5742, 0.0029],
      [-0.0611, 1.5742, 0.0029],
      [0.0856, 1.5793, 0.0029],
      [-0.0856, 1.5793, 0.0029],
      [0.0168, 1.5966, 0.0039],
      [-0.0168, 1.5966, 0.0039],
    ],
    plume: [1.5527, 1.6251, 0.0173],
  },
  // The roped rim rising behind to the neck rope's height: its middle 1.518 m up at the nape (157946), 5.5 cm over its height at the ears.
  nape: 0.056,
};
/**
 * Lochner's pauldron, its shell fitted to the silhouettes of the front and back photographs (151931, 157946) as half-spans of their two sides
 * (measured in the armour studio): the outer side 33 cm out at 1.20 m, 30 cm at 1.30 m and 23 cm at 1.40 m, the top 1.445 m from 12 to 17 cm out and falling
 * to 1.42 m at 21 cm; five lames under the main plate. The haute-piece stands on the main plate's front (./haute.ts).
 */
const LOCHNER_PAULDRON: ArmStyle['pauldron'] = {
  size: 1.06,
  // Three lames under the main plate, the lowest alone etched along its edge, ending 1.28 m up at the outside (151931); their edges and rope A
  // (1.352 m up at x 0.17, 1.396 at x 0.25) rising 29, 23, 19 and 16 degrees from the front against the ropes' 29, 23.5, 22 and 16.
  down: 3,
  front: 1.0,
  back: 1.0,
  // Its outside drawn out, where both photographs put the lames' outline (157946, 151931).
  flat: -0.007,
  round: 0.2,
  plain: true,
  split: 0.031,
  low: -0.066,
  share: 0.42,
  etchFrom: 2,
  // Each lame's edge a twisted rope, as the main plate's.
  lameRope: 0.003,
  wing: -0.95,
  // Behind the outside the edges come down 4 cm on to the rear lobe, the lames on under it; the lobe's foot 1.25 m up, only its lower band
  // etched (157946).
  slope: { out: 0.055, bow: 0.014, floor: -0.126, back: -0.082, lobe: [2.3, 2.9], rise: -0.04, to: 2.75, border: 2.7 },
  close: 0.65,
  over: 0.06,
  sections: [
    [0.1465, 0.014, 0.006, 0.006, 0, -0.033, 2.4, 2.4],
    [0.13, 0.0453, 0.04, 0.045, 0, -0.0358, 2.5, 2.5],
    [0.1125, 0.0523, 0.052, 0.058, 0, -0.0286, 2.6, 2.5],
    [0.0849, 0.0618, 0.062, 0.07, 0, -0.0228, 2.7, 2.6],
    [0.065, 0.0726, 0.07, 0.08, 0, -0.0161, 2.7, 2.6],
    [0.044, 0.0802, 0.076, 0.086, 0, -0.0112, 2.8, 2.6],
    [0.002, 0.0863, 0.084, 0.096, 0, 0.0047, 2.8, 2.6],
    [-0.0456, 0.0977, 0.09, 0.102, 0, 0.0058, 2.9, 2.6],
    [-0.092, 0.1047, 0.088, 0.098, 0, 0.003, 2.8, 2.5],
    [-0.122, 0.107, 0.082, 0.09, 0, -0.0004, 2.6, 2.4],
    [-0.156, 0.1049, 0.076, 0.082, 0, -0.0079, 2.5, 2.3],
  ],
  // The rope traced on 151931 less the shoulders' offset from the medial line; the face leaning forward 61 degrees, toward the front, out and
  // down: its foot 3.3 cm under the rope (the band from the front) and 6 cm behind it (DT271714's band of 5.7 to 6.7 cm), on the shell's
  // front; the fin on up in the face's plane to the tip both photographs give.
  plate: {
    top: [
      [-0.107, 0.0866, 0.1796],
      [-0.0859, 0.0983, 0.1571],
      [-0.0656, 0.1096, 0.1403],
      [-0.0446, 0.1228, 0.1385],
      [-0.0225, 0.1381, 0.1325],
      [-0.006, 0.1544, 0.1112],
    ],
    foot: [
      [-0.107, 0.053, 0.1185],
      [-0.0859, 0.0647, 0.096],
      [-0.0656, 0.0759, 0.0792],
      [-0.0446, 0.0892, 0.0773],
      [-0.0225, 0.1045, 0.0713],
      [-0.006, 0.1208, 0.0501],
    ],
    fin: [
      [0.0022, 0.1732, 0.1201],
      [0.0084, 0.1865, 0.1253],
      [0.0099, 0.1931, 0.1326],
    ],
    width: 0.0132,
    // DT271714: an etched band along the face's foot and a stripe across its middle, nine studs under a bold rope. The face darkens by what it
    // mirrors alone, the steel room's floor below it: DP272451 shows it mid grey, 0.34 of the breastplate's light, the court's render 0.09; the
    // rest of that gap goes with the haute's geometry (work unit 35, the court-colour pass).
    etch: { border: 0.26, stripe: [2.45, 2.9] },
    studs: { count: 9, at: 0.13 },
    rope: 0.0034,
  },
};
// The gauntlets as the front photograph shows them (sfma29.151.2 151931, at 1.75 m): the cuff a bell 14 cm across at its roped rim, narrowing
// hard over 9.5 cm to 7.5 cm at the wrist, a band of 1.7 cm round its top and 1.5 cm round its roped lower edge; seven of eight narrow roped
// lames showing between the cuff and the roped knuckle ridge; the fingers about 9 cm long, curled into a fist.
const LOCHNER_ARM: ArmStyle = {
  pauldron: LOCHNER_PAULDRON,
  // The couter's fan in front of the bend, round over the cop 3 cm outside the joint and pointed 10.5 cm inside it, 11.5 cm tall, its middle
  // 1.5 cm over the joint, an etched cross on it: from its point to the cop's outer edge 17.5 cm, as in the photograph (151931). On the mounted
  // armour's bent arm it faces out over the elbow (DT271714). The cop without the old wing's swell and a little smaller, its outer edge 3.4 cm
  // beyond the upper cannon's against the photograph's 3.1.
  couter: { size: 0.95, wing: 0, shield: { inner: 0.105, outer: 0.03, up: 0.015, height: 0.115, stand: 0.08, turn: 1.4 } },
  cuff: { flare: 0.006, point: 0.016, length: 0.095, rivets: true, cone: true, bell: [0.06, 0.029], bands: [0.017, 0.015], roped: true },
  handLames: 8,
  // The turner's two big ropes cross the upper arm's axis 4.3 and 6.3 cm under the shoulder's height in both photographs (1.263 and 1.243 m).
  turner: [0.045, 0.067],
  // The fist: the fingers' backs hanging straight under the ridge, the second joints half turned under, so that its foot is 5.5 to 6 cm under
  // the ridge (5.5 to 6.9 cm in 151931, left and right).
  knuckles: [0.2, 1.6, 2.2],
  fist: 0.75,
  mitten: false,
  banded: true,
  rivets: true,
  under: 'mail',
};
const LOCHNER_LEG: LegStyle = { tasset: { kind: 'lames', count: 5, length: 0.2, swell: 1, upright: [0.119, 0.15] }, wing: 0.035, toe: 'bear', banded: true, girth: 0.88, straps: false, rivets: true, spurs: true };
export const LOCHNER: Suit = { trunk: LOCHNER_TRUNK, helm: LOCHNER_HELM, leftArm: LOCHNER_ARM, rightArm: LOCHNER_ARM, legs: LOCHNER_LEG, sag: 0.001 };
export const MILANESE: Suit = { trunk: PEASCOD, helm: ITALIAN_HELM, leftArm: ITALIAN_ARM, rightArm: ITALIAN_ARM, legs: { ...ITALIAN_LEG, tasset: { kind: 'lames', count: 7, length: 0.3, swell: 1 } } };

// Under the fauld and in the seat, the rider's dark hose and the saddle's black leather show, not the mannequin's grey felt.
// The mail darker than the plates, as in the photograph.
export const BRIGHT: Palette = {
  saddle: { colour: '#cfc8b4', roughness: 0.95, metalness: 0 },
  velvet: { colour: '#211c1d', roughness: 0.95, metalness: 0 },
  cloth: { colour: '#24211f', roughness: 0.9, metalness: 0 },
  mail: { colour: '#45474a', roughness: 0.66, metalness: 0.6, etched: 'mail' },
  // The bridle, reins and stirrup leathers read black against the dark horse.
  leather: { colour: '#15120f', roughness: 0.7, metalness: 0 },
};
/** Etched all over: the whole surface a little greyer and softer than bright steel. */
export const WORKED: Palette = { steel: { colour: '#c6c6c1', roughness: 0.5, metalness: 0.74 }, saddle: { colour: '#d8cfb6', roughness: 0.95, metalness: 0 } };

/**
 * The Lochner group as the court shows it (DP272451, P7): the saddle's velvet nearly black, the armour's straps black leather; the bridle and the
 * broad reins are olive cloth, the role 'rein' (./roles.ts), and its leather (girth, stirrup leathers, glove palms, soles) stays dark.
 */
export const LOCHNER_COLOURS: Palette = {
  // Black velvet worn grey-brown, as the photographs show the saddle's bolsters and edging (DT271714: about a third of the bright plate).
  saddle: { colour: '#3c3c3d', roughness: 0.95, metalness: 0 },
  velvet: { colour: '#3c3c3d', roughness: 0.95, metalness: 0 },
  cloth: { colour: '#24211f', roughness: 0.9, metalness: 0 },
  mail: { colour: '#64666a', roughness: 0.6, metalness: 0.65, etched: 'coarse mail' },
  leather: { colour: '#211c17', roughness: 0.9, metalness: 0 },
  strap: { colour: '#1b1714', roughness: 0.8, metalness: 0 },
  faded: { colour: '#1b1714', roughness: 0.8, metalness: 0 },
};
