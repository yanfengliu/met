/** The suits and colours of the mounted armours' riders (./mounted.ts MOUNTED): the German suit of the Freyberg armour (22874) and the Milanese. */
import { ITALIAN_ARM } from './arm.js';
import type { ArmStyle } from './arm.js';
import type { Suit } from './figure.js';
import { ITALIAN_HELM } from './helmet.js';
import type { Helm } from './helmet.js';
import { ITALIAN_LEG } from './leg.js';
import type { LegStyle } from './leg.js';
import type { Palette } from './sculpt.js';
import { PEASCOD } from './torso.js';
import type { Trunk } from './torso.js';

/** A globose breast of the 1530s and 40s: full at mid chest, the waist level, a fauld of three lames and a culet. */
const GLOBOSE: Trunk = {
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
  // No medallions: two etched bands in a V from the armpits to the waist (DT271706).
  medallions: false,
  vees: { from: 0.12, to: 0.86, reach: 0.8, half: 0.055 },
  fauld: { count: 5, depth: 0.1 },
  culet: { count: 2, depth: 0.06 },
  shoulderStraps: false,
  // The high collar standing round the neck, flaring out 3 cm at its roped top (172895).
  collar: { base: 1.35, top: 1.466, count: 2, flare: 0.03 },
};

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
