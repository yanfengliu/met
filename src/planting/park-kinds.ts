/**
 * The park's trees: six kinds told apart from the air and from the paths by their outlines, their leaves and their tones, one shape of each. A plant's own
 * height, breadth, turn and tone (./plants.ts) make every tree of a kind another one. What stands where: src/model/site/park-trees.ts and ./crowns-far.ts.
 * The kinds are the ones the architects' photograph from the air shows (docs/research/exterior-images.md #74) and the park is known for; their numbers are
 * the species' usual ones and choices.
 */
import type { Foliage, Rgb } from './crown.js';
import { kind } from './kinds.js';
import type { Kind } from './kinds.js';

/** The kinds by number: a plant's `shape`, and a far tree's cluster of boughs (./far-lumps.ts). */
export const ELM = 0;
export const MAPLE = 1;
export const OAK = 2;
export const PINE = 3;
export const OPEN = 4;
export const SHRUB = 5;

/** The tone a crown has whose plant names none: the reflectance of its leaves on the whole, linear. A plant's `tint` is its own tone over this one. */
export const PARK_TONE: Rgb = [0.078, 0.115, 0.02];
/** Old leaves in the crown's shade, and the new growth at its edge, as shares of the tone: deeper and greener within, yellower at the light. */
const toned = (r: number, g: number, b: number): Rgb => [PARK_TONE[0] * r, PARK_TONE[1] * g, PARK_TONE[2] * b];

const LEAVES: Foliage = {
  cells: ['parkA', 'parkB'], sprays: 1560, length: 1.12, width: 1.12, fold: 0.32, droop: 0.24, level: 0.16,
  inner: toned(0.42, 0.52, 0.62), outer: toned(1.34, 1.26, 0.95), depth: 3, twig: 0.075, onTwigs: true,
};

/** A vase, as elms grow: narrow below, spreading to a broad top. */
const vase = (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.66) ** 2)) * Math.min(1, 0.55 + t);
/** A tall oval, as maples and lindens grow in company. */
const oval = (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - 0.44) / 0.6) ** 2));
/** A broad dome on a level foot, as an oak that has stood alone. */
const dome = (t: number): number => Math.min(1, 0.72 + 2.2 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.3) / 0.71) ** 2));
/** An old white pine: long boughs in tiers from a third of the way up, drawn in to a ragged top. */
const plume = (t: number): number => Math.min(1, 0.62 + 1.5 * t) * Math.max(0.12, 1 - t) ** 0.62;
/** A bush: round, down to the ground. */
const mound = (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - 0.3) / 0.74) ** 2));

/** In the order of the numbers above. Heights and spreads are those of a middling tree; the plants run from half to one and a half times that. */
export const PARK_KINDS: readonly Kind[] = [
  kind({ seed: 17, height: 16, clear: 3.6, spread: 12.6, outline: vase, clumps: 18, points: 420, step: 0.62, leader: 0.45, lift: 0.3, girth: 0.38 }, LEAVES, { fill: 0.94, flat: 0.72, frayed: true, paired: true }),
  kind({ seed: 28, height: 16, clear: 2.6, spread: 9.8, outline: oval, clumps: 18, points: 400, step: 0.6, leader: 0.8, lift: 0.16, girth: 0.32 }, { ...LEAVES, cells: ['parkB', 'parkA'] }, { fill: 0.94, flat: 0.8, frayed: true, paired: true }),
  kind({ seed: 43, height: 14.4, clear: 2.6, spread: 13, outline: dome, clumps: 22, points: 440, step: 0.64, leader: 0.5, lift: 0.1, girth: 0.42 }, { ...LEAVES, sprays: 1700 }, { fill: 0.94, flat: 0.72, frayed: true, paired: true }),
  kind({ seed: 61, height: 16.5, clear: 2.4, spread: 9.4, outline: plume, clumps: 30, points: 420, step: 0.56, leader: 0.97, lift: 0.04, girth: 0.32, plump: 0.74, tiers: 7 }, {
    ...LEAVES, cells: ['pine'], sprays: 1500, length: 0.94, width: 0.94, fold: 0.12, droop: 0.12, level: 0.62, inner: toned(0.5, 0.56, 0.75), outer: toned(1.24, 1.2, 1.1),
  }, { fill: 0.92, flat: 0.5, frayed: true, paired: true }),
  kind({ seed: 74, height: 14.5, clear: 3.2, spread: 11.2, outline: vase, clumps: 17, points: 460, step: 0.58, leader: 0.55, lift: 0.24, girth: 0.3, plump: 0.7 }, { ...LEAVES, cells: ['sprig'], sprays: 900 }, { fill: 0.62, flat: 0.7, frayed: true, paired: true }),
  kind({ seed: 85, height: 5, clear: 0.7, spread: 5.4, outline: mound, clumps: 13, points: 220, step: 0.34, leader: 0.35, lift: 0.12, girth: 0.12, plump: 0.82 }, {
    ...LEAVES, sprays: 760, length: 0.66, width: 0.66, twig: 0.05,
  }, { fill: 0.94, flat: 0.8, frayed: true, paired: true }),
];

/** How high each kind stands at its own size, metres: what `topOf` (./kinds.ts) finds, written out so that placing the trees grows none of them (trees.test.ts). */
export const PARK_TOPS: readonly number[] = [17.61, 17.45, 15.79, 16.38, 15.09, 5.74];
/** How wide each kind's crown is at its own size, metres, its outer sprays with it. */
export const PARK_ACROSS: readonly number[] = PARK_KINDS.map(({ habit, foliage }) => habit.spread + 0.8 * foliage.length);
