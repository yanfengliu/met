/**
 * Plain capital lettering for signs, as strokes: each letter a few straight lines on a field four wide and six high, drawn as flat bars. Only the letters
 * and figures the avenue's signs need. The city's street names stand in white on green, a letter's stroke about a sixth of its height.
 */
import type { Coat, CoatBuilder, P3 } from './coat.js';

type Line = readonly (readonly [x: number, y: number])[];

const S: Line = [[4, 5], [3, 6], [1, 6], [0, 5], [0, 4.1], [1, 3.3], [3, 2.8], [4, 1.9], [4, 1], [3, 0], [1, 0], [0, 1]];
const O: Line = [[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]];
const LETTERS: Readonly<Record<string, readonly Line[]>> = {
  0: [O],
  1: [[[1, 5], [2, 6], [2, 0]]],
  2: [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]],
  3: [[[0, 5.2], [1, 6], [3, 6], [4, 5.1], [4, 4.1], [3, 3.2], [1.6, 3.2]], [[3, 3.2], [4, 2.3], [4, 1], [3, 0], [1, 0], [0, 0.9]]],
  4: [[[3, 0], [3, 6], [0, 2], [4, 2]]],
  5: [[[4, 6], [0.4, 6], [0.2, 3.2], [3, 3.6], [4, 2.6], [4, 1], [3, 0], [1, 0], [0, 0.8]]],
  6: [[[4, 5.2], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.4], [3, 3.3], [0, 3]]],
  7: [[[0, 6], [4, 6], [1.4, 0]]],
  8: [[[1, 3.2], [0, 4.1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4.1], [3, 3.2], [1, 3.2], [0, 2.3], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.3], [3, 3.2]]],
  9: [[[0, 0.8], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 3.6], [1, 2.7], [4, 3]]],
  A: [[[0, 0], [2, 6], [4, 0]], [[0.8, 2], [3.2, 2]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3.1], [3.2, 3.1]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3.1], [4, 3.1]]],
  M: [[[0, 0], [0, 6], [2, 2.6], [4, 6], [4, 0]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  O: [O],
  S: [S],
  W: [[[0, 6], [1, 0], [2, 4.4], [3, 0], [4, 6]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  t: [[[1.2, 5.6], [1.2, 0.8], [2, 0], [3, 0]], [[0, 4], [3, 4]]],
  v: [[[0, 4], [1.7, 0], [3.4, 4]]],
};
/** A letter's width with the gap after it, in the field's own steps. */
const PITCH = 5.6;

/** `text` in the plane z, read from +Z: its middle over x, its foot at y, `high` metres tall. */
export function write(b: CoatBuilder, text: string, x: number, y: number, z: number, high: number, c: Coat, bold = 1): void {
  const unit = high / 6;
  const half = 0.5 * bold * unit;
  let left = x - (0.5 * PITCH * text.length - 0.8) * unit;
  for (const letter of text) {
    for (const line of LETTERS[letter] ?? []) {
      for (let k = 0; k + 1 < line.length; k += 1) {
        const [ax, ay] = line[k] ?? [0, 0];
        const [bx, by] = line[k + 1] ?? [0, 0];
        const long = Math.hypot(bx - ax, by - ay) || 1;
        // The bar runs half its width past both ends, so that corners close.
        const [ux, uy] = [((bx - ax) / long) * half, ((by - ay) / long) * half];
        const at = (px: number, py: number, along: number, side: number): P3 => [left + px * unit + along * ux - side * uy, y + py * unit + along * uy + side * ux, z];
        b.face([at(ax, ay, -1, -1), at(bx, by, 1, -1), at(bx, by, 1, 1), at(ax, ay, -1, 1)], c);
      }
    }
    left += PITCH * unit;
  }
}
