/**
 * The lawns, in strips between the lines of the site's grid (./grid.ts). A lawn needs a point where it ends, and wherever its ground leaves the straight line
 * between two others; along a line of the grid it has only those, and a line that needs none is passed over. Where a strip ends it keeps every corner of the
 * grid, which the walls and curbs beside it stand on.
 */
import type { Point } from './footprint.js';

/** Metres the lawn may pass over or under a corner of the grid along a line, and in the middle of a piece: about what the grid's own cells are off the ground's curve. */
const OFF = 0.003;
const MIDDLE = 0.005;
/** The longest step from one of its points to the next, and from one line to the next, metres, which keep its light even. */
const LONGEST = 10;
const DEEPEST = 5;

/** The grid as the lawns read it. */
export interface LawnGrid {
  readonly xs: readonly number[];
  readonly zs: readonly number[];
  /** The number of the lawn that covers each whole cell, or 0, row by row. */
  readonly lawn: Uint8Array;
  /** The ground's level at a corner of a lawn. */
  readonly level: (lawn: number, x: number, z: number) => number;
}

/** Calls `lay` with convex outlines, counter-clockwise in (x, z) with z up, that cover the lawns: each a fan about its first point. */
export function lawnStrips({ xs, zs, lawn, level }: LawnGrid, lay: (lawn: number, outline: readonly Point[]) => void): void {
  const [wide, deep] = [xs.length, zs.length];
  const own = (i: number, j: number): number => (i < 0 || i + 1 >= wide || j < 0 || j + 1 >= deep ? 0 : (lawn[j * (wide - 1) + i] ?? 0));
  const levels: Float64Array[] = [];
  for (let j = 0; j + 1 < deep; j += 1) {
    for (let i = 0; i + 1 < wide; i += 1) {
      const n = own(i, j);
      if (n === 0) continue;
      const known = (levels[n] ??= new Float64Array(wide * deep).fill(NaN));
      for (const k of [j * wide + i, j * wide + i + 1, (j + 1) * wide + i, (j + 1) * wide + i + 1]) if (Number.isNaN(known[k])) known[k] = level(n, xs[k % wide] ?? 0, zs[Math.floor(k / wide)] ?? 0);
    }
  }
  /**
   * Whether the corners between the a-th and the one `count` steps of `step` on lie within OFF of the straight line between the two; `line` says how far each
   * is along it, from its entry `first` on.
   */
  const straight = (y: Float64Array, a: number, step: number, count: number, line: readonly number[], first: number): boolean => {
    const from = line[first] ?? 0, low = y[a] ?? NaN;
    const slope = ((y[a + count * step] ?? NaN) - low) / ((line[first + count] ?? 0) - from);
    for (let m = 1; m < count; m += 1) if (Math.abs(low + slope * ((line[first + m] ?? 0) - from) - (y[a + m * step] ?? NaN)) > OFF) return false;
    return true;
  };
  /** Whether the four corners a, b and the two `over` them lie so near one plane that their two diagonals pass each other within MIDDLE twice over. */
  const even = (y: Float64Array, a: number, b: number, over: number): boolean => !(Math.abs((y[a] ?? NaN) - (y[b] ?? NaN) - (y[a + over] ?? NaN) + (y[b + over] ?? NaN)) > 4 * MIDDLE);
  /** Whether no lawn needs the lines between the a-th and the b-th: none ends along one, or bends there. */
  const passes = (a: number, b: number): boolean => {
    if ((zs[b] ?? 0) - (zs[a] ?? 0) > DEEPEST) return false;
    const [p, q] = [a * wide, b * wide];
    // The lawn whose edge toward the next cell has been found straight.
    let known = 0;
    for (let i = 0; i + 1 < wide; i += 1) {
      const n = own(i, b - 1);
      if (n !== own(i, b - 2)) return false;
      const y = levels[n];
      if (y !== undefined && !((n === known || straight(y, p + i, wide, b - a, zs, a)) && straight(y, p + i + 1, wide, b - a, zs, a) && even(y, p + i, q + i, 1))) return false;
      known = n;
    }
    return true;
  };
  const rows = [0];
  for (let a = 0; a + 1 < deep; a = rows.at(-1) ?? deep) {
    let b = a + 1;
    while (b + 1 < deep && passes(a, b + 1)) b += 1;
    rows.push(b);
  }
  /** The points of the r-th of these lines that the lawns on either side of it need. */
  const needed = (r: number): Uint8Array => {
    const kept = new Uint8Array(wide);
    const j = rows[r] ?? 0;
    const line = j * wide;
    const over = [rows[r - 1], rows[r + 1]].flatMap((other) => (other === undefined ? [] : [(other - j) * wide]));
    let last = 0;
    for (let i = 0; i < wide; i += 1) {
      const [n, west, south, corner] = [own(i, j), own(i - 1, j), own(i, j - 1), own(i - 1, j - 1)];
      if (n === west && n === south && n === corner) continue;
      kept[i] = 1;
      // From the last end to this one, in steps as long as the ground allows.
      const y = levels[west || corner];
      for (let a = last; y !== undefined && a < i; ) {
        let b = a + 1;
        while (b < i && (xs[b + 1] ?? 0) - (xs[a] ?? 0) <= LONGEST && straight(y, line + a, 1, b + 1 - a, xs, a) && over.every((o) => even(y, line + a, line + b + 1, o))) b += 1;
        kept[b] = 1;
        a = b;
      }
      last = i;
    }
    return kept;
  };
  let low = needed(0);
  for (let r = 0; r + 1 < rows.length; r += 1) {
    const [j0, j1] = [rows[r] ?? 0, rows[r + 1] ?? 0];
    const high = needed(r + 1);
    for (let i = 0; i + 1 < wide; ) {
      const n = own(i, j0);
      let end = i + 1;
      if (n !== 0) {
        while (own(end, j0) === n) end += 1;
        const on = (kept: Uint8Array): number[] => xs.slice(i, end + 1).filter((_, k) => kept[i + k] === 1);
        zip(on(low), on(high), zs.slice(j0, j1 + 1), (outline) => { lay(n, outline); });
      }
      i = end;
    }
    low = high;
  }
}

/** Joins the points at `a` on the first of the lines `z` with those at `b` on the last, which begin and end alike; its two ends keep the corners between. */
function zip(a: readonly number[], b: readonly number[], z: readonly number[], lay: (outline: readonly Point[]) => void): void {
  const [z0, z1] = [z[0] ?? 0, z.at(-1) ?? 0];
  const between = z.slice(1, -1);
  let [p, q] = [0, 0];
  while (p + 1 < a.length || q + 1 < b.length) {
    const [a0, b0, a1, b1] = [a[p] ?? 0, b[q] ?? 0, a[p + 1] ?? Infinity, b[q + 1] ?? Infinity];
    // The shorter of the two ways across goes first, or of two alike the one from the first line's near end to the last line's far end, as a cell of the grid is
    // cut; and each end of the strip is an edge of a piece with its third corner opposite.
    const below = a1 < Infinity && Math.abs(a1 - b0) < Math.abs(b1 - a0) - 1e-9;
    const first = p + q === 0 ? between.map((at): Point => [a0, at]).reverse() : [];
    if (below) p += 1;
    else q += 1;
    const last = p + 1 === a.length && q + 1 === b.length ? between.map((at): Point => [a[p] ?? 0, at]) : [];
    const [a2, b2] = [a[p] ?? 0, b[q] ?? 0];
    if (last.length > 0) lay([below ? [a0, z0] : [b0, z1], [a2, z0], ...last, [b2, z1]]);
    else lay([below ? [a2, z0] : [b2, z1], [b0, z1], ...first, [a0, z0]]);
  }
}
