/**
 * What of its photograph a painting shows (./picture-edges.ts, scripts/met-picture-edges.ts): the window inside the backdrop's edges, and, in the corners round a
 * picture that is no rectangle, gilt in the place of the backdrop's black. Every frame has four straight rails here (../collection/frames.ts), and a real one round
 * an oval or an arch fills its corners so (a choice: no photograph of these rooms was found that shows one near enough).
 */
import { PICTURE_EDGES, SHAPED_PICTURES } from './picture-edges.js';
import { outside, type Edges } from './picture-outline.js';
import { SAMPLE_SIDE } from './samples-decode.js';

const WHOLE: Edges = [0, 0, 0, 0];
let edges: ReadonlyMap<number, Edges> | null = null;
/** How many of its grid's cells show the backdrop on each side of a painting. */
export function windowOf(id: number): Edges {
  edges ??= new Map(PICTURE_EDGES.trim().split(/\s+/).map((row) => {
    const [work = '', sides = ''] = row.split(':');
    const [left = 0, top = 0, right = 0, bottom = 0] = Array.from(sides, (digit) => Number.parseInt(digit, 36));
    return [Number(work), [left, top, right, bottom] as const];
  }));
  return edges.get(id) ?? WHOLE;
}

/** The corner pieces' gilt as the atlas holds a colour: next to the picture, where they slope down to it in shade, one cell farther out, and beyond. */
const GILT = [[58, 46, 28], [122, 98, 60], [150, 121, 74]] as const;

/** A picture that is no rectangle, in an atlas: its slot, and the window of the slot that it shows. */
export type Shaped = readonly [col: number, row: number, window: Edges];
export const shapedIn = (slots: ReadonlyMap<number, readonly [number, number]>): readonly Shaped[] =>
  SHAPED_PICTURES.flatMap((id): Shaped[] => {
    const slot = slots.get(id);
    return slot === undefined ? [] : [[slot[0], slot[1], windowOf(id)]];
  });

/** Gilds the corners round such pictures in an atlas's texels, `stride` to a row. */
export function gild(texels: Uint8Array, stride: number, shaped: readonly Shaped[]): Uint8Array {
  for (const [col, row, window] of shaped) {
    const first = (row * stride + col) * SAMPLE_SIDE;
    const far = outside({ texels, first, stride, side: SAMPLE_SIDE }, window);
    for (let cell = 0; cell < far.length; cell += 1) {
      const steps = far[cell] ?? 0;
      if (steps === 0) continue;
      const [r, g, b] = GILT[steps - 1] ?? GILT[0];
      const at = 4 * (first + Math.floor(cell / SAMPLE_SIDE) * stride + (cell % SAMPLE_SIDE));
      texels[at] = r;
      texels[at + 1] = g;
      texels[at + 2] = b;
    }
  }
  return texels;
}
