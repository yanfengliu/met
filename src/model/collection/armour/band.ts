/**
 * Etched bands on a patch. A band is a run of etched cells: this finds which way each etched cell's band runs (the longer way of the etched area it
 * lies in) and gives each of its corners a place in the band: `along`, the distance along the band counted in band widths, so that an ornament
 * drawn from it keeps its proportions where the band widens, and `across`, 0 at one edge of the band and 1 at the other. The material draws the
 * ornament from the two (palette.ts); a band that closes on itself round a limb is fitted to a whole number of the ornament's repeats.
 */
import type { Vector3 } from './vec.js';
import { MOTIF } from './roles.js';

/** One repeat of the ornament along a band, in band widths. */
export const REPEAT = 2;

export interface BandCell {
  /** The band's number within the patch: cells of one band share their corners. */
  readonly band: number;
  /** The band's width across this cell, in metres. */
  readonly width: number;
  /** The four corners, (i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1): the column and row a shared corner is known by, and `[along, across]`. */
  readonly corners: readonly { readonly column: number; readonly row: number; readonly along: number; readonly across: number }[];
}

/**
 * The band of every etched cell of a grid of `cells` by `rows` cells, whose corner (i, j) is `at(i, j)` (`at` takes any column when the grid
 * wraps). The result is indexed `j * cells + i`; a plain cell has none.
 */
export function bands(at: (i: number, j: number) => Vector3, cells: number, rows: number, wrap: boolean, nameOf: (i: number, j: number) => number, level?: (i: number, j: number) => boolean): (BandCell | undefined)[] {
  // A cell's band name, −1 for a plain cell or one off the grid; cells are of one band only when their names agree.
  const name = (i: number, j: number): number => {
    if (j < 0 || j >= rows) return -1;
    if (wrap) return nameOf(((i % cells) + cells) % cells, j);
    return i >= 0 && i < cells ? nameOf(i, j) : -1;
  };
  let current = -1;
  const levelled = (i: number, j: number): boolean => level?.(((i % cells) + cells) % cells, j) ?? false;
  const is = (i: number, j: number): boolean => {
    const n = name(i, j);
    return n >= 0 && n === current;
  };
  // A cell's size along its row and along its column.
  const wide = (i: number, j: number): number => (at(i, j).distanceTo(at(i + 1, j)) + at(i, j + 1).distanceTo(at(i + 1, j + 1))) / 2;
  const tall = (i: number, j: number): number => (at(i, j).distanceTo(at(i, j + 1)) + at(i + 1, j).distanceTo(at(i + 1, j + 1))) / 2;
  // Which way each etched cell's band runs: 1 along its row, 2 along its column.
  const way = new Uint8Array(cells * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cells; i++) {
      current = name(i, j);
      if (!is(i, j)) continue;
      let along = wide(i, j);
      for (let k = 1; k < cells && is(i - k, j); k++) along += wide(i - k, j);
      for (let k = 1; k < cells && is(i + k, j); k++) along += wide(i + k, j);
      let upright = tall(i, j);
      for (let k = 1; is(i, j - k); k++) upright += tall(i, j - k);
      for (let k = 1; is(i, j + k); k++) upright += tall(i, j + k);
      // A motif stands upright in its band (across, from row to row): its cells run along their row, whichever way is longer.
      way[j * cells + i] = along >= upright || levelled(i, j) ? 1 : 2;
    }
  }
  const wayOf = (i: number, j: number): number => (is(i, j) ? (way[j * cells + (((i % cells) + cells) % cells)] ?? 0) : 0);
  const numbers = new Map<string, number>();
  const numberOf = (key: string): number => {
    let n = numbers.get(key);
    if (n === undefined) {
      n = numbers.size;
      numbers.set(key, n);
    }
    return n;
  };
  // Along a band, in band widths, at each corner line it crosses: found once for each band.
  const runs = new Map<string, number[]>();
  const out: (BandCell | undefined)[] = new Array<BandCell | undefined>(cells * rows).fill(undefined);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cells; i++) {
      current = name(i, j);
      const w = wayOf(i, j);
      if (w === 0) continue;
      if (w === 2) {
        // The band runs along the column: it spans columns a to b of this row.
        let a = i;
        let b = i;
        while (i - a < cells - 1 && wayOf(a - 1, j) === 2) a--;
        while (b - a < cells - 1 && wayOf(b + 1, j) === 2) b++;
        if (wrap && a < 0) {
          a += cells;
          b += cells;
        }
        const column = i < a ? i + cells : i;
        const key = `2:${String(a)}:${String(b)}:${String(current)}`;
        let run = runs.get(key);
        if (run === undefined) {
          const across = (r: number): number => {
            let sum = 0;
            for (let c = a; c <= b; c++) sum += at(c, r).distanceTo(at(c + 1, r));
            return sum;
          };
          run = [0];
          for (let r = 0; r < rows; r++) {
            const step = (at(a, r).distanceTo(at(a, r + 1)) + at(b + 1, r).distanceTo(at(b + 1, r + 1))) / 2;
            run.push((run[r] ?? 0) + step / Math.max(1e-6, (across(r) + across(r + 1)) / 2));
          }
          runs.set(key, run);
        }
        const span = (r: number): number => {
          let sum = 0;
          for (let k = a; k <= b; k++) sum += at(k, r).distanceTo(at(k + 1, r));
          return sum;
        };
        const place = (c: number, r: number): number => {
          let sum = 0;
          let total = 0;
          for (let k = a; k <= b; k++) {
            const d = at(k, r).distanceTo(at(k + 1, r));
            if (k < c) sum += d;
            total += d;
          }
          return total > 0 ? sum / total : 0;
        };
        const corner = (c: number, r: number): BandCell['corners'][number] => ({ column: c, row: r, along: run[r] ?? 0, across: place(c, r) });
        const width = (span(j) + span(j + 1)) / 2;
        out[j * cells + i] = { band: numberOf(key), width, corners: [corner(column, j), corner(column + 1, j), corner(column + 1, j + 1), corner(column, j + 1)] };
      } else {
        // The band runs along the row: it spans rows a to b of this column.
        let a = j;
        let b = j;
        while (wayOf(i, a - 1) === 1) a--;
        while (wayOf(i, b + 1) === 1) b++;
        const key = `1:${String(a)}:${String(b)}:${String(current)}`;
        let run = runs.get(key);
        if (run === undefined) {
          const across = (c: number): number => {
            let sum = 0;
            for (let r = a; r <= b; r++) sum += at(c, r).distanceTo(at(c, r + 1));
            return sum;
          };
          run = [0];
          for (let c = 0; c < cells; c++) {
            const step = (at(c, a).distanceTo(at(c + 1, a)) + at(c, b + 1).distanceTo(at(c + 1, b + 1))) / 2;
            run.push((run[c] ?? 0) + step / Math.max(1e-6, (across(c) + across(c + 1)) / 2));
          }
          if (wrap) {
            // Closed round the limb: a whole number of repeats.
            const total = run[cells] ?? 0;
            const fitted = Math.max(1, Math.round(total / REPEAT)) * REPEAT;
            if (total > 0) run = run.map((v) => (v * fitted) / total);
          }
          runs.set(key, run);
        }
        const span = (c: number): number => {
          let sum = 0;
          for (let k = a; k <= b; k++) sum += at(c, k).distanceTo(at(c, k + 1));
          return sum;
        };
        const place = (c: number, r: number): number => {
          let sum = 0;
          let total = 0;
          for (let k = a; k <= b; k++) {
            const d = at(c, k).distanceTo(at(c, k + 1));
            if (k < r) sum += d;
            total += d;
          }
          return total > 0 ? sum / total : 0;
        };
        const corner = (c: number, r: number): BandCell['corners'][number] => ({ column: c, row: r, along: run[c] ?? 0, across: place(c, r) });
        const width = (span(i) + span(i + 1)) / 2;
        out[j * cells + i] = { band: numberOf(key), width, corners: [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)] };
      }
    }
  }
  return out;
}

/** Where a band's motif stands: its along shifted to centre the motif, and turned end for end where its band runs downhill. */
export interface MotifShift {
  readonly shift: number;
  readonly middle: number;
  readonly flipAlong: boolean;
  readonly flipAcross: boolean;
}

/**
 * A band carrying a motif is centred on it: its along counted from its middle, the motif's middle there. And it stands upright: a roundel's bust
 * looks up its band's across, a figure's head up its along, so either is turned end for end where it runs downhill (`heightOf` a corner's height).
 */
export function motifShifts(banded: readonly (BandCell | undefined)[], cellOrnament: readonly (string | undefined)[], heightOf: (column: number, row: number) => number): Map<number, MotifShift> {
  const motifShift = new Map<number, MotifShift>();
  for (let k = 0; k < banded.length; k++) {
    const cell = banded[k];
    const ornament = cellOrnament[k] ?? 'run';
    const length = MOTIF[ornament];
    if (cell === undefined || length === undefined) continue;
    const known = motifShift.get(cell.band);
    if (known !== undefined) continue;
    let lo = Infinity;
    let hi = -Infinity;
    let n = 0;
    let sl = 0;
    let sa = 0;
    let sy = 0;
    let sly = 0;
    let say = 0;
    for (let q = 0; q < banded.length; q++) {
      const other = banded[q];
      if (other?.band !== cell.band) continue;
      for (const c of other.corners) {
        lo = Math.min(lo, c.along);
        hi = Math.max(hi, c.along);
        const y = heightOf(c.column, c.row);
        n++;
        sl += c.along;
        sa += c.across;
        sy += y;
        sly += c.along * y;
        say += c.across * y;
      }
    }
    const middle = (lo + hi) / 2;
    const rises = (sxy: number, sx: number): boolean => sxy / n - (sx / n) * (sy / n) >= 0;
    motifShift.set(cell.band, {
      shift: length / 2 - middle,
      middle,
      flipAlong: ornament === 'figure' && !rises(sly, sl),
      flipAcross: (ornament === 'roundel' || ornament === 'scales') && !rises(say, sa),
    });
  }
  return motifShift;
}
