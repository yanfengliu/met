/**
 * The kinds of trees on the site, each a few shapes, as numbers: how each grows, what leaves it carries, and the plain mass that stands for its crown in the
 * model. Sizes: docs/research/exterior.md [P5] to [P10] for the plaza's, surroundings.md for the park's (crowns 16 to 19 m high); habits are the species'
 * usual ones and choices. Leaf colours are reflectances of living leaves in linear light: about a tenth of the green comes back, a third as much of the blue.
 * Nothing here is a mesh, so a worker can read it (./grow.ts); the meshes in the model: ./species.ts.
 */
import { grow } from './branches.js';
import type { Branches, Clump, Habit } from './branches.js';
import type { Foliage } from './crown.js';
import { massArrays } from './wood.js';
import type { MassShape } from './wood.js';

export interface Kind {
  readonly habit: Habit;
  readonly foliage: Foliage;
  readonly mass: MassShape;
  /** The grown branches: worked out when first asked for, and kept. */
  readonly tree: () => Branches;
}

function kind(habit: Habit, foliage: Foliage, mass: MassShape): Kind {
  let tree: Branches | null = null;
  return { habit, foliage, mass, tree: () => (tree ??= grow(habit)) };
}

/** How high a kind stands at its own size, metres: its highest limb or the top of its mass. */
export function topOf({ habit, mass, tree }: Kind): number {
  const { at, radius, count, clumps } = tree();
  let top = 0;
  for (let n = 0; n < count; n += 1) top = Math.max(top, (at[3 * n + 1] ?? 0) + (radius[n] ?? 0));
  const { position } = massArrays(clumps, habit.seed, mass);
  for (let k = 1; k < position.length; k += 3) top = Math.max(top, position[k] ?? 0);
  return top;
}

/** An egg standing on its broad end. */
const egg = (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - 0.36) / 0.66) ** 2));

const PLANE: Foliage = {
  cells: ['planeA', 'planeB'], sprays: 960, length: 0.86, width: 0.86, fold: 0.34, droop: 0.3, level: 0.3,
  inner: [0.052, 0.098, 0.027], outer: [0.095, 0.162, 0.042], depth: 3, twig: 0.022,
};

/** The groves' London planes: young trees on bare stems, their crowns light and open. */
export const PLANES: readonly Kind[] = [52, 77, 91].map((seed, k) => kind({
  seed, height: 10.6 + 0.5 * k, clear: 3.1, spread: 6.2 - 0.3 * k, outline: egg, clumps: 15, points: 380, step: 0.42, leader: 0.72, lift: 0.22, girth: 0.13,
}, PLANE, { fill: 0.8, flat: 0.74, frayed: true }));

/** A clipped linden's crown, metres: how long it is along the row, how deep, and the levels of its foot and top on a stem 2.8 m clear (exterior.md [P8]). */
const LINDEN = { along: 4.6, deep: 3.4, low: 2.7, high: 5.5 } as const;

const LINDEN_LEAVES: Foliage = {
  cells: ['lindenA', 'lindenB'], sprays: 1400, length: 0.64, width: 0.64, fold: 0.3, droop: 0.2, level: 0.25,
  inner: [0.04, 0.085, 0.02], outer: [0.085, 0.155, 0.035], depth: 4, twig: 0.018,
  box: { x: LINDEN.along, z: LINDEN.deep, low: LINDEN.low, high: LINDEN.high },
};

/** The allées' little-leaf lindens, pruned as a hedge on stems. */
export const LINDENS: readonly Kind[] = [9, 31].map((seed) => kind({
  seed, height: LINDEN.high, clear: LINDEN.low, spread: LINDEN.along, outline: () => 1, clumps: 30, points: 620, step: 0.33, leader: 0.5, lift: 0.02, girth: 0.12, plump: 0.74,
  box: { x: LINDEN.along - 0.5, z: LINDEN.deep - 0.5 },
}, LINDEN_LEAVES, { fill: 0.94, flat: 0.8, paired: true, frayed: true }));

/** Broad at the foot, drawn up to a blunt point. */
const cone = (t: number): number => Math.min(1, 0.78 + 1.4 * t) * Math.max(0, 1 - t ** 1.6) ** 0.75;

/** The front's southern magnolias: dense evergreen cones about two storeys tall, their boughs in tiers, their leaves glossy above and brown with down below (Hałun 2023; Schneider 2019). */
export const MAGNOLIAS: readonly Kind[] = [51, 64].map((seed) => kind({
  seed, height: 8.7, clear: 0.6, spread: 4.9, outline: cone, clumps: 44, points: 420, step: 0.34, leader: 0.94, lift: 0.25, girth: 0.16, plump: 0.84, tiers: 7,
}, {
  cells: ['magnoliaFan', 'magnoliaTop'], sprays: 2300, length: 0.37, width: 0.37, fold: 0, droop: 0, level: 0.4,
  inner: [0.012, 0.022, 0.009], outer: [0.03, 0.052, 0.018], depth: 3, twig: 0.02, whorls: { flat: 0.62 },
}, { fill: 0.98, flat: 0.62, fine: true, heart: Array.from({ length: 6 }, (_, k): Clump => ({ x: 0, y: 2.4 + 1.15 * k, z: 0, r: 1.05 - 0.11 * k })) }));

const PARK: Foliage = {
  cells: ['parkA', 'parkB'], sprays: 1560, length: 1.12, width: 1.12, fold: 0.32, droop: 0.24, level: 0.16,
  inner: [0.036, 0.075, 0.018], outer: [0.078, 0.142, 0.032], depth: 3, twig: 0.05,
};

/** The park's trees at their full height, metres: the crown's box stays within 0.8 of it across, which is what src/model/site/park.ts keeps clear. */
export const PARK_TREE_HEIGHT = 16;

/** A vase, as elms grow: narrow below, spreading to a broad top. */
const vase = (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.66) ** 2)) * Math.min(1, 0.55 + t);
/** A tall oval, as oaks and lindens grow in company. */
const oval = (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - 0.44) / 0.6) ** 2));
/** A broad dome on a level foot, as a tree standing alone. */
const dome = (t: number): number => Math.min(1, 0.72 + 2.2 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.3) / 0.71) ** 2));

/** The park's elms, oaks and lindens: a choice of three habits, 14 to 16 m tall at scale 1 (surroundings.md: crowns 16 to 19 m high). */
export const PARK_KINDS: readonly Kind[] = [
  kind({ seed: 17, height: PARK_TREE_HEIGHT, clear: 3.6, spread: 12.6, outline: vase, clumps: 18, points: 420, step: 0.62, leader: 0.45, lift: 0.3, girth: 0.3 }, PARK, { fill: 0.86, flat: 0.72, frayed: true }),
  kind({ seed: 28, height: PARK_TREE_HEIGHT, clear: 3.0, spread: 10.4, outline: oval, clumps: 18, points: 420, step: 0.6, leader: 0.8, lift: 0.16, girth: 0.27 }, { ...PARK, cells: ['parkB', 'parkA'], inner: [0.032, 0.062, 0.017], outer: [0.062, 0.118, 0.03] }, { fill: 0.86, flat: 0.78, frayed: true }),
  kind({ seed: 43, height: 14.2, clear: 2.6, spread: 12.8, outline: dome, clumps: 19, points: 420, step: 0.62, leader: 0.55, lift: 0.12, girth: 0.32 }, { ...PARK, inner: [0.042, 0.083, 0.021], outer: [0.096, 0.158, 0.036] }, { fill: 0.86, flat: 0.72, frayed: true }),
];
