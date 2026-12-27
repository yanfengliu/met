/**
 * The kinds of trees on the plaza and the roof garden, as numbers: how each grows, what leaves it carries, and the plain mass that stands for its crown in the
 * model. The park's: ./park-kinds.ts. Sizes: docs/research/exterior.md [P5] to [P10]; habits are the species' usual ones and choices. Leaf colours are
 * reflectances of living leaves in linear light: about a tenth of the green comes back, a third as much of the blue.
 * Nothing here is a mesh, so a worker can read it (./grow.ts); the meshes in the model: ./species.ts.
 */
import { grow } from './branches.js';
import type { Branches, Habit } from './branches.js';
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

export function kind(habit: Habit, foliage: Foliage, mass: MassShape): Kind {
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

/** Broad from its foot to the middle, then ever faster to a point. */
const spire = (t: number): number => Math.min(1, 0.8 + 1.4 * t) * Math.max(0, 1 - t ** 2.6) ** 0.75;

/**
 * The front's southern magnolias, the south one first: evergreens in tiers of boughs with the wall to be seen between them, their leaves glossy above and brown
 * with down below, set in whorls. Hałun 2023 has the north one 10.3 to 11 m tall and 5.6 m across at its widest, half that at four fifths of its height;
 * its stem stands beside the steps' block, and the crown leans out from that and from the wall.
 */
export const MAGNOLIAS: readonly Kind[] = ([[837, 1], [2893, -1]] as const).map(([seed, way]) => kind({
  seed, height: 10.7, clear: 0.2, spread: 5, outline: spire, clumps: 84, points: 760, step: 0.36, leader: 0.95, lift: 0.22, girth: 0.17, plump: 0.8, tiers: 8, loose: 0.7, taper: 0.35,
  off: [-0.15 * way, 0.8], beside: { way, at: 1.25, front: 1.2, top: 3.3, walk: 2.5 },
}, {
  cells: ['magnoliaA', 'magnoliaB'], sprays: 3000, length: 0.27, width: 0.135, fold: 0, droop: 0, level: 0.4,
  inner: [0.008, 0.016, 0.007], outer: [0.019, 0.045, 0.013], depth: 3, twig: 0.02, whorls: { flat: 0.62, leaves: 8 },
}, { fill: 0.86, flat: 0.62, frayed: true }));

/** Small trees on the Cantor terrace (exterior.md section 7). Their habits and the colours of their blossom and yellow-green leaves are estimates. */
const GARDEN = { clear: 2.29, outline: egg, clumps: 16, points: 270, step: 0.225, girth: 0.102, plump: 0.72 };
const GARDEN_LEAVES: Foliage = {
  cells: ['lindenA', 'lindenB'], sprays: 800, length: 0.46, width: 0.46, fold: 0.34, droop: 0.24, level: 0.25,
  inner: [0.045, 0.067, 0.015], outer: [0.23, 0.222, 0.046], depth: 2, twig: 0.01,
};
const GARDEN_MASS = { fill: 0.86, flat: 0.72, frayed: true };

export const CANTOR: readonly Kind[] = [
  kind({ ...GARDEN, seed: 43, height: 4.3, spread: 4.1, leader: 0.35, lift: 0.32 }, {
    ...GARDEN_LEAVES, sprays: 1080, outer: [0.095, 0.144, 0.033], bloom: { inner: [0.168, 0.082, 0.192], outer: [0.386, 0.214, 0.477] },
  }, GARDEN_MASS),
  kind({ ...GARDEN, seed: 21, height: 4.4, spread: 4.5, leader: 0.5, lift: 0.25 }, GARDEN_LEAVES, GARDEN_MASS),
];
