/**
 * Parts of the kit's armours (../collection/armour/far.ts) set up again in the Arms and Armor Court's cases: a half armour, a bust, a helmet or a bard is
 * its armour's far form cut down to the runs of vertices that draw those plates. ./armor-parts.test.ts holds every run to the kit's own names.
 */
import { Matrix4 } from 'three';

import { armourFarGeometry } from '../collection/armour/far.js';
import type { Pen, P3 } from './armor-mesh.js';

/** The armour a cut comes from, and its runs of vertices: from the first to one past the last. */
export interface Cut {
  readonly id: number;
  readonly runs: readonly (readonly [number, number])[];
}

/** The standing Italian armour 22973, facing +Z on y = 0, its waist at 1.03 and the crown of its helmet at 1.79. */
export const ITALIAN = {
  /** Head to tassets, both arms: for a case on a wall, so without the backplate. */
  half: { id: 22973, runs: [[60, 192], [436, 2742], [3247, 3373]] },
  /** Head, trunk and pauldrons. */
  bust: { id: 22973, runs: [[60, 1760], [2084, 2292]] },
  helm: { id: 22973, runs: [[1142, 1552]] },
  gauntlets: { id: 22973, runs: [[1876, 2084], [2408, 2616]] },
} as const satisfies Record<string, Cut>;

/** The armour for man and horse 22874, facing +X, its hooves on y = 0. */
export const FREYBERGS = {
  half: { id: 22874, runs: [[1800, 1932], [2140, 3267], [3475, 3507]] },
  bust: { id: 22874, runs: [[1800, 2817], [2963, 3089]] },
  shaffron: { id: 22874, runs: [[624, 1028]] },
  horse: { id: 22874, runs: [[0, 1800], [3715, 3857]] },
} as const satisfies Record<string, Cut>;

/** The armour for man and horse 35739, as 22874. */
export const LOCHNERS = {
  half: { id: 35739, runs: [[1480, 1612], [1647, 2996], [3204, 3224]] },
  bust: { id: 35739, runs: [[1480, 2206], [2514, 2668]] },
  helm: { id: 35739, runs: [[1826, 2052]] },
  shaffron: { id: 35739, runs: [[625, 842]] },
  horse: { id: 35739, runs: [[0, 1480], [3432, 3582]] },
} as const satisfies Record<string, Cut>;

/** Draws a cut moved by `matrix` over the pen's frame, its colours times `tint` (linear). */
export function armour(pen: Pen, { id, runs }: Cut, matrix: Matrix4, tint?: P3): void {
  const geometry = armourFarGeometry(id);
  for (const [from, to] of runs) pen.graft(geometry, from, to, matrix, tint);
}

/** A rider's trunk set upright over the origin, facing +Z: `y` is the height in the saddle that comes to 0, `x` how far before the horse's middle it is. */
export const unseated = (x: number, y: number, lean: number): Matrix4 =>
  new Matrix4().makeRotationX(-lean).multiply(new Matrix4().makeRotationY(-Math.PI / 2)).multiply(new Matrix4().makeTranslation(-x, -y, 0));
