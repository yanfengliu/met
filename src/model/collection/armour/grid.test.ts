/**
 * The coarse forms' grid (./grid.ts) with the far form's bands drawn as their mean tone (Sculpt `meanBands`, a mounted armour's `meanFarBands`):
 * - `farGrid` with `mean` keeps no line for an etched band, only the thinned lines and an edge between two other roles, where without it every
 *   band's edges are lines of their own;
 * - `meanBands` gives each far cell the role most of it has, an etched cell counting as the plate's own, and each corner of the plate's own role
 *   the share of the cells of that role round it that the bands cover, read on the plate's own grid by parameter area, with the ornament covering
 *   most; a corner with no band round it gets none. A closed plate's closing cell runs on round its seam.
 * Bound: fixtures on the plate's own grid of lines, which is all the two functions read of a plate; that the real far form of 35739 draws no band
 * as a stripe is ./lochner.test.ts's.
 */
import { describe, expect, it } from 'vitest';

import { farGrid, meanBands } from './grid.js';
import type { PlateSpec } from './loft.js';
import { ETCHED, etched } from './roles.js';

/** A plate's lines and roles alone: what `farGrid` and `meanBands` read of it. */
const plateOf = (ts: readonly number[], as: readonly number[], role: PlateSpec['role'], farRows: number, farColumns: number): PlateSpec =>
  ({ ts, as, role, farRows, farColumns }) as unknown as PlateSpec;

describe('the far grid with its bands drawn as their mean tone', () => {
  // Eight rows by eight columns of its own; a band over t 0.25 to 0.5, and velvet where t is over 0.875 and a under 0.25.
  const lines = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1];
  const open = plateOf(lines, lines, (t, a) => (t > 0.875 && a < 0.25 ? 'velvet' : t > 0.25 && t < 0.5 ? etched('test', 'roundel') : undefined), 3, 3);

  it('keeps no line for a band, and keeps the lines between other roles', () => {
    expect(farGrid(open, false), 'striped: the band’s two edges are lines').toEqual([[0, 0.25, 0.5, 0.875, 1], [0, 0.25, 0.5, 1]]);
    expect(farGrid(open, false, open.ts, open.as, 1, true), 'mean: the velvet’s edge alone').toEqual([[0, 0.5, 0.875, 1], [0, 0.25, 0.5, 1]]);
  });

  it('gives each cell the role most of it has, and each corner of the plate’s own role the share its bands cover round it', () => {
    const mean = meanBands(open, false, [0, 0.5, 0.875, 1], [0, 0.25, 0.5, 1]);
    expect([mean.role(0, 0), mean.role(0, 2), mean.role(1, 2)]).toEqual([undefined, 'velvet', undefined]);
    // The first cell is half band; the corner between it, its neighbour and the two plain cells under them a quarter; by the velvet none.
    expect([mean.cover(0, 0), mean.cover(1, 1), mean.cover(0, 2), mean.cover(3, 3)]).toEqual([[0.5, 'roundel'], [0.25, 'roundel'], undefined, undefined]);
  });

  it('runs a closed plate’s closing cell on round its seam', () => {
    const quarter = Math.PI / 2;
    const round = plateOf([0, 1], [0, quarter, 2 * quarter, 3 * quarter], (_t, a) => (a > 3 * quarter ? ETCHED : undefined), 2, 2);
    const [ts, as] = farGrid(round, true, round.ts, round.as, 1, true);
    expect([ts, as]).toEqual([[0, 1], [0, 2 * quarter]]);
    // The closing cell, from half round to the seam, is half band: both its corners, each shared with the plain cell, a quarter.
    const mean = meanBands(round, true, ts, as);
    expect([mean.cover(0, 0), mean.cover(1, 0), mean.cover(0, 1)]).toEqual([[0.25, 'run'], [0.25, 'run'], [0.25, 'run']]);
  });
});
