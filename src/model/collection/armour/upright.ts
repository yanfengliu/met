/**
 * Bands that run upright down a plate whose columns go round a loft: the column through a band's middle moved, row by row, so that it keeps
 * the x it has at a reference row, and the columns near it moved with it, less with distance; the band's edges as columns at that row. Lochner's
 * fauld and tassets (sfma29.151.2, 151931): their bands run plumb from the waist to the tassets' feet while the hips widen and the tassets hang
 * out over the thighs.
 */
export interface Plumb {
  /** The band's edges, in the grid's column parameter, at the reference row. */
  readonly edges: readonly [number, number];
  /** How far to move column `a` at row `t`. */
  readonly shift: (t: number, a: number) => number;
}

/**
 * `x(t, a)` is the plate's |x| at row `t` and column `a` before any move, rising with `a` over [`lo`, `hi`]; `band` is the band's [inner, outer]
 * |x|; columns further than `fade` from the band's middle stay where they are.
 */
export function plumb(x: (t: number, a: number) => number, ref: number, lo: number, hi: number, band: readonly [number, number], fade: number): Plumb {
  const at = (t: number, target: number): number => {
    let p = lo;
    let q = hi;
    for (let k = 0; k < 40; k++) {
      const m = (p + q) / 2;
      if (x(t, m) < target) p = m;
      else q = m;
    }
    return (p + q) / 2;
  };
  const middle = (band[0] + band[1]) / 2;
  const centre = at(ref, middle);
  const moves = new Map<number, number>();
  const move = (t: number): number => {
    let d = moves.get(t);
    if (d === undefined) {
      d = at(t, middle) - centre;
      moves.set(t, d);
    }
    return d;
  };
  return {
    edges: [at(ref, band[0]), at(ref, band[1])],
    shift: (t, a) => move(t) * Math.max(0, 1 - ((a - centre) / fade) ** 2),
  };
}
