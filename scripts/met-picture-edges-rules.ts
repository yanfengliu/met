/**
 * Where a picture ends in its photograph. The museum photographs many paintings out of their frames, on black, and a painting's grid of 128 × 128 samples
 * holds the black round the canvas too. Hung as it is, such a picture stands in a dark gap inside its frame. This finds the gap on each side, in cells.
 */
export const SIDE = 128;

/** The cells that show the backdrop: on the left, at the top, on the right and at the bottom. */
export type Edges = readonly [number, number, number, number];

/** The most of a side that is taken for backdrop: a fifth of the photograph. */
export const MOST = 26;
/** The backdrop's black, in sRGB bytes. The darkest painted grounds stand above it. */
const BLACK = 5;

/** The edges in `rgba`, a grid's sRGB bytes in rows from the upper left. */
export function edgesIn(rgba: Uint8Array): Edges {
  const depth = (side: number): number => {
    /** A channel of the j-th cell of the i-th line inward from a side. */
    const cell = (i: number, j: number, c: number): number => {
      const far = SIDE - 1 - i;
      const [x, y] = side === 0 ? [i, j] : side === 1 ? [j, i] : side === 2 ? [far, j] : [j, far];
      return rgba[(y * SIDE + x) * 4 + c] ?? 0;
    };
    /** The share of a line's cells that are black, and its mean light, by the brightest channel. */
    const black = (i: number): number => {
      let count = 0;
      for (let j = 0; j < SIDE; j += 1) if (cell(i, j, 0) <= BLACK && cell(i, j, 1) <= BLACK && cell(i, j, 2) <= BLACK) count += 1;
      return count / SIDE;
    };
    const light = (from: number, lines = 1): number => {
      let sum = 0;
      for (let i = from; i < from + lines; i += 1) for (let j = 0; j < SIDE; j += 1) sum += Math.max(cell(i, j, 0), cell(i, j, 1), cell(i, j, 2));
      return sum / lines / SIDE;
    };
    let n = 0;
    while (n < MOST && black(n) >= 0.97) n += 1;
    if (n === 0) {
      // A few stand on grey: lines of one even colour that end in a step.
      const middle = [0, 1, 2].map((c) => Array.from({ length: SIDE }, (_, j) => cell(0, j, c)).sort((a, b) => a - b)[SIDE / 2] ?? 0);
      const even = (i: number): boolean => {
        let count = 0;
        for (let j = 0; j < SIDE; j += 1) if (middle.every((v, c) => Math.abs(cell(i, j, c) - v) <= 5)) count += 1;
        return count >= 0.97 * SIDE;
      };
      let k = 0;
      while (k < MOST / 2 && even(k)) k += 1;
      if (k >= 2 && Math.max(...middle) - Math.min(...middle) <= 8 && Math.abs(light(k + 1, 3) - light(0)) >= 10) n = k;
    }
    // The cells that the canvas's own edge fills in part. The tip of a gabled panel is none.
    for (let k = 0; k < 3 && light(n) < 0.5 * light(n + 1, 4) && black(n + 3) < 0.5; k += 1) n += 1;
    return Math.min(n, MOST);
  };
  return [depth(0), depth(1), depth(2), depth(3)];
}

export interface Photographed {
  readonly id: number;
  readonly size: { readonly w: number; readonly h: number };
  readonly image?: { readonly width: number; readonly height: number } | undefined;
}

/** How far a photograph's shape is from the work's recorded width and height, once its edges are left out. */
function astray({ size, image }: Photographed, [left, top, right, bottom]: Edges): number {
  if (image === undefined) return 0;
  return Math.abs(Math.log((image.width * (SIDE - left - right) * size.h) / (image.height * (SIDE - top - bottom) * size.w)));
}

/**
 * The table's rows, by number: `437290:4343`, a digit of base 36 for each side. A work whose recorded shape speaks against its edges keeps its whole photograph:
 * the photograph shows more than the picture, as its carved frame (436236) or the room it stands in (13052).
 */
export function edgeRows(works: readonly Photographed[], gridOf: (id: number) => Uint8Array): string[] {
  return [...works].sort((a, b) => a.id - b.id).flatMap((work) => {
    const edges = shownEdges(work, gridOf(work.id));
    return edges.every((n) => n === 0) ? [] : [`${String(work.id)}:${edges.map((n) => n.toString(36)).join('')}`];
  });
}
function shownEdges(work: Photographed, grid: Uint8Array): Edges {
  const edges = edgesIn(grid);
  return astray(work, edges) > astray(work, [0, 0, 0, 0]) + 0.06 ? [0, 0, 0, 0] : edges;
}

/** The least share of its window that a picture which is no rectangle leaves black. Of the committed samples' the least leaves 4.6 %, and no other picture over 2 %. */
const CORNERS = 0.04;
/** Vanderlyn's panorama: its photograph shows the round room it lines. */
const ROOM = 13052;
/** The pictures that are no rectangles, by number. `share` is src/model/galleries/picture-outline.ts `shareOutside` over a grid of these samples. */
export function shapedPictures(works: readonly Photographed[], gridOf: (id: number) => Uint8Array, share: (grid: Uint8Array, edges: Edges) => number): number[] {
  return works.filter((work) => {
    const grid = gridOf(work.id);
    return work.id !== ROOM && share(grid, shownEdges(work, grid)) > CORNERS;
  }).map(({ id }) => id).sort((a, b) => a - b);
}
