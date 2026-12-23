/**
 * The outline of a picture that is no rectangle, an oval, a roundel, an arched or a gabled panel, in its photograph on black. The script that lists such pictures
 * (scripts/met-picture-edges.ts) reads this too, as Node does, so nothing is imported here.
 */

/** A picture's grid of `side` by `side` cells within sRGB texels, four bytes each: its first texel, and the texels from one row to the next. */
export interface Grid {
  readonly texels: Uint8Array;
  readonly first: number;
  readonly stride: number;
  readonly side: number;
}
/** The cells of a grid that show the backdrop alone: on the left, at the top, on the right and at the bottom. What they leave is the picture's window. */
export type Edges = readonly [left: number, top: number, right: number, bottom: number];

/** The brightest channel of the backdrop, in sRGB bytes: the darkest painted grounds stand above it. And of the cells that the picture's own edge fills in part. */
const [BLACK, HALF] = [5, 30];

const middle3 = (a: number, b: number, c: number): number => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
/** Each number's median with the two on either side: a step stays where it is, and what is no more than two wide goes. */
function smoothed(runs: readonly number[]): number[] {
  const at = (i: number): number => runs[Math.max(0, Math.min(runs.length - 1, i))] ?? 0;
  return runs.map((e, i) => {
    const [a, b, c, d] = [at(i - 2), at(i - 1), at(i + 1), at(i + 2)];
    return middle3(e, Math.max(Math.min(a, b), Math.min(c, d)), Math.min(Math.max(a, b), Math.max(c, d)));
  });
}

/**
 * The cells of the window that lie outside the picture: black ones, in line from an edge of the window. For each, how many cells it is from the picture along its
 * line, 3 for 3 or more; 0 for all others. The samples come in blocks of four, some with a black a little lighter than the rest, so the outline is smoothed.
 */
export function outside({ texels, first, stride, side }: Grid, [left, top, right, bottom]: Edges): Uint8Array {
  const far = new Uint8Array(side * side);
  const level = (x: number, y: number): number => {
    const i = 4 * (first + y * stride + x);
    return Math.max(texels[i] ?? 0, texels[i + 1] ?? 0, texels[i + 2] ?? 0);
  };
  const [wide, high] = [side - left - right, side - top - bottom];
  /** From one edge of the window inward, line by line: `x` and `y` of the first line's first cell, the step along a line and the step to the next. */
  const from = (x: number, y: number, dx: number, dy: number, most: number, lines: number, nx: number, ny: number): void => {
    const runs = Array.from({ length: lines }, (_, i) => {
      const [x0, y0] = [x + i * nx, y + i * ny];
      let n = 0;
      while (n < most && level(x0 + n * dx, y0 + n * dy) <= BLACK) n += 1;
      if (n > 0) for (let k = 0; k < 2 && n < most && level(x0 + n * dx, y0 + n * dy) <= HALF; k += 1) n += 1;
      return n;
    });
    smoothed(smoothed(runs)).forEach((n, i) => {
      for (let k = 0; k < n; k += 1) {
        const cell = (y + i * ny + k * dy) * side + x + i * nx + k * dx;
        const steps = Math.min(3, n - k);
        const before = far[cell] ?? 0;
        far[cell] = before === 0 ? steps : Math.min(before, steps);
      }
    });
  };
  from(left, top, 1, 0, wide, high, 0, 1);
  from(side - right - 1, top, -1, 0, wide, high, 0, 1);
  from(left, top, 0, 1, high, wide, 1, 0);
  from(left, side - bottom - 1, 0, -1, high, wide, 1, 0);
  return far;
}

/** The share of the window that lies outside the picture. */
export function shareOutside(grid: Grid, edges: Edges): number {
  const [left, top, right, bottom] = edges;
  return outside(grid, edges).reduce((n, cells) => n + (cells > 0 ? 1 : 0), 0) / ((grid.side - left - right) * (grid.side - top - bottom));
}
