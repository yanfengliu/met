/** A figure ready to be cut in stone: its field, the box it lies in, and where it wants the finest chisel. Worker-safe. */
import type { Field } from '../sculpture/field.js';
import type { V3 } from '../sculpture/vec.js';
import type { Frame } from './frame.js';
import { net, outside } from './nets.js';
import type { Extent, Focus, Shell } from './nets.js';
import { thin } from './thin.js';
import { untangled } from './untangle.js';

export interface Work {
  readonly field: Field;
  readonly extent: Extent;
  readonly head?: Frame;
  /** Where the finest grain lies when it is not to go over the whole head, whose hair is thick. */
  readonly face?: { readonly c: V3; readonly r: number };
  readonly hands?: readonly V3[];
  /** How far round each of `hands` that grain goes, when it is not a man's hand. */
  readonly fist?: number;
  /** How much finer than a whole figure it is cut: a bust, whose rope and folds are as small as a statue's fingers. Head and hands keep their own grain. */
  readonly grain?: number;
  /** Hems or the turned edge of an oval base make its field steeper (./nets.ts). */
  readonly steep?: boolean;
  /** Cast in bronze, not cut in marble. */
  readonly bronze?: boolean;
  /** Where the mount's steel shows instead of the work. */
  readonly metal?: (x: number, y: number, z: number) => boolean;
}

/** How closely a figure is cut: for the eye within a few steps, and for across the court. */
export type Tier = 'near' | 'far';
/**
 * The lattice's cell, how many times finer the head and the hands are, how much more an error counts on the head and where two pieces meet, and the grid on which the
 * skin is checked for pockets (./untangle.ts): the one the forms' test lays over the near form, and the one the closure test lays over the far.
 */
const CELLS: Readonly<Record<Tier, readonly [cell: number, head: number, hand: number, worth: number, seam: number, grid: number]>> = {
  near: [0.0145, 4.7, 2.9, 9, 9, 208], far: [0.031, 3.2, 1.8, 22, 1, 64],
};

/** The longest edge thinning may leave on a near form, metres: over a longer one the light of a fold's foot runs out on the smooth stone as a streak. */
const LONGEST = 0.06;

/** The figure's skin at one tier, with at most `most` triangles. `coarser` widens the cells: a far form that only shows from farther off wants less. */
export function cut({ field, extent, head, face, hands = [], fist = 0.12, grain = 1, steep = false }: Work, tier: Tier, most: number, coarser = 1): Shell {
  const [whole, forHead, forHand, worth, seam, grid] = CELLS[tier];
  const cell = whole * grain * coarser;
  const foci: Focus[] = [];
  if (head) foci.push({ c: face?.c ?? head.p(0, 0.02, 0), r: face?.r ?? 0.185, fine: forHead * grain, under: head.p(0, -0.145, -0.02), up: head.d(0, 1, 0.12) });
  for (const c of hands) foci.push({ c, r: fist, fine: forHand * grain });
  const coarse = tier === 'far';
  const shell = net(field, extent, cell, foci, steep ? 2.1 : 1.4, coarse);
  const [c, near] = face ? [face.c, 0.55 * face.r * face.r] : [head?.o ?? [0, 0, 0], head ? 0.036 : 0];
  // The rims of two pieces lie a few millimetres under each other's skin: there neither may stray.
  const skin = thin(shell, most, (x, y, z) => ((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2 < near ? worth : foci.some((f) => Math.abs(outside(f, x, y, z)) < 2 * cell) ? seam : 1), coarse ? Infinity : LONGEST);
  return untangled(skin, grid);
}
