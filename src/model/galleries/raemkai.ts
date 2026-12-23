/**
 * The Tomb Chapel of Raemkai (Met 590874, gallery 102), as it stands in the Museum (docs/research/interior-images.md #139): a wall of pale limestone cut in
 * registers of bearers of offerings, turning forward at its two ends, and in its middle a false door, three jambs stepping back to a narrow niche, with a
 * ledge for offerings. It is an abbreviated elevation within the record's envelope: the jambs' and the lintels' breadths are estimates, and the figures
 * are a drawing (src/model/egypt/tomb-painting.ts), not a copy of the relief.
 */
import { Matrix4 } from 'three';

import { SHEET, sheet } from '../egypt/tomb-painting.js';

export const RAEMKAI = 590874;
/** Pale limestone, cut in registers. */
export const RELIEFS = sheet('#cdb68a', SHEET.relief, SHEET.registers, 3);

/** A block from one corner to the other, in shares of the whole: x and z from the middle, y from the foot, z toward the visitor. */
const part = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Matrix4 =>
  new Matrix4().makeScale(x1 - x0, y1 - y0, z1 - z0).setPosition((x0 + x1) / 2, y0, (z0 + z1) / 2);

/** Half the false door's breadth. */
const DOOR = 0.132;
export const CHAPEL: readonly Matrix4[] = [
  ...[-1, 1].flatMap((side) => {
    const at = (a: number, b: number, y0: number, y1: number, z1: number): Matrix4 => part(Math.min(side * a, side * b), y0, -0.5, Math.max(side * a, side * b), y1, z1);
    return [
      at(DOOR + 0.0008, 0.3, 0, 1, -0.32), at(0.3015, 0.452, 0, 1, -0.31), at(0.4535, 0.5, 0, 1, 0.5),
      ...[0, 1, 2].map((i) => at(DOOR - 0.032 * i - 0.031, DOOR - 0.032 * i, 0.071, 0.94 - 0.097 * i - 0.092, -0.17 - 0.073 * i)),
    ];
  }),
  ...[0, 1, 2].map((i) => part(-DOOR + 0.032 * i, 0.94 - 0.097 * i - 0.091, -0.5, DOOR - 0.032 * i, 0.94 - 0.097 * i, -0.16 - 0.073 * i)),
  part(-DOOR, 0.9405, -0.5, DOOR, 1, -0.32),
  part(-0.036, 0.07, -0.5, 0.036, 0.655, -0.43),
  part(-DOOR, 0, -0.5, DOOR, 0.07, -0.055),
];
