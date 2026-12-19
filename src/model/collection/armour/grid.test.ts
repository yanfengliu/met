/**
 * The coarse forms' grid (./grid.ts) with the far form's bands drawn as their mean tone (Sculpt `meanBands`, a mounted armour's `meanFarBands`):
 * - `farGrid` with `mean` keeps no line for an etched band, only the thinned lines and an edge between two other roles, where without it every
 *   band's edges are lines of their own;
 * - `meanBands` gives each far cell the role most of it has, an etched cell counting as the plate's own, and each corner of the plate's own role
 *   the share of the cells of that role round it that the bands cover, read on the plate's own grid by parameter area, with the ornament covering
 *   most; a corner with no band round it gets none. A closed plate's closing cell runs on round its seam. A plate whose rows or columns run
 *   downward, as many of 35739's do (its pauldrons' plates, its crinet's lames), reads as the same plate with its lines run upward: each cell's
 *   area is its size, so its shares are its bands' and its role the one with the most area (review 5 of work unit 35, M1).
 * - A run of lames (./loft.ts `lames`) whose border starts at a later lame draws it on the far form's one plate in the lames it names, each a
 *   stripe within that lame's own strip along its proud edge, whichever way the run goes and whichever edge is proud; 35739's pauldron's run
 *   (./riders.ts: three lames down, the border 0.42 of a lame from the third on) draws its stripe on the far form exactly where the near form's
 *   is (review 5 of work unit 35, M2). Every lame the border names keeps its stripe, over runs of 2 to 10 lames at shares of 0.22 to 0.72 and
 *   22874's and 35739's crinets (./bard.ts: 10 lames at 0.3, 8 at 0.22): rows spread evenly over the run, as they were before `0ef7a23`, lost a
 *   stripe wherever no row's middle fell inside it (review 7 of work unit 35, m5).
 * Bound: fixtures on the plate's own grid of lines, which is all the two functions read of a plate; that the real far form of 35739 draws no band
 * as a stripe is ./lochner.test.ts's.
 */
import { describe, expect, it } from 'vitest';

import { farGrid, meanBands } from './grid.js';
import { lames, upright } from './loft.js';
import type { PlateSpec } from './loft.js';
import { ETCHED, etched, palette } from './roles.js';
import { Sculpt } from './sculpt.js';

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

  it('reads a plate whose rows or columns run downward as the same plate with its lines run upward', () => {
    // The open plate with its rows run downward: the same cells and corners, its rows counted from the top.
    const down = plateOf([...lines].reverse(), lines, open.role, 3, 3);
    const [ts, as] = farGrid(down, false, down.ts, down.as, 1, true);
    expect([ts, as]).toEqual([[1, 0.875, 0.5, 0], [0, 0.25, 0.5, 1]]);
    const byRows = meanBands(down, false, ts, as);
    expect([byRows.role(0, 0), byRows.role(1, 0), byRows.role(0, 2)]).toEqual(['velvet', undefined, undefined]);
    expect([byRows.cover(0, 3), byRows.cover(1, 2), byRows.cover(0, 0)]).toEqual([[0.5, 'roundel'], [0.25, 'roundel'], undefined]);
    // And with its columns run downward: its columns counted from the far side.
    const back = plateOf(lines, [...lines].reverse(), open.role, 3, 3);
    const [bts, bas] = farGrid(back, false, back.ts, back.as, 1, true);
    expect([bts, bas]).toEqual([[0, 0.5, 0.875, 1], [1, 0.5, 0.25, 0]]);
    const byColumns = meanBands(back, false, bts, bas);
    expect([byColumns.role(2, 2), byColumns.role(0, 2), byColumns.role(2, 0)]).toEqual(['velvet', undefined, undefined]);
    expect([byColumns.cover(3, 0), byColumns.cover(2, 1), byColumns.cover(3, 3)]).toEqual([[0.5, 'roundel'], [0.25, 'roundel'], undefined]);
  });

  it('gives a cell the role with the most area whichever way its rows run', () => {
    // A cell a quarter velvet takes the plate's own role, which most of it has.
    for (const rows of [[0, 0.25, 0.5, 0.75, 1], [1, 0.75, 0.5, 0.25, 0]]) {
      const quarter = plateOf(rows, [0, 1], (t) => (t > 0.75 ? 'velvet' : undefined), 2, 1);
      expect(meanBands(quarter, false, [rows[0] ?? 0, rows[4] ?? 0], [0, 1]).role(0, 0), `rows ${rows.join(', ')}`).toBeUndefined();
    }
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

/** A run of lames: `count` from `from` to `to`, its border `share` of a lame along each proud edge from the lame `first` on. */
interface Run {
  readonly from: number;
  readonly to: number;
  readonly count: number;
  readonly share: number;
  readonly first: number;
  readonly proud: 'to' | 'from';
}

/** The rows, as [low, high] in `t`, of the far form's cells in the border's role: velvet, a role of its own, up a loft of one section whose heights are its `t`. */
function farBorder(run: Run): (readonly [number, number])[] {
  const sc = new Sculpt('steel', 'far');
  const loft = upright([[-1, 0.1, 0.1, 0.1], [1, 0.1, 0.1, 0.1]]);
  lames(sc, { loft, as: [-1, 0, 1], from: run.from, to: run.to, count: run.count, proud: run.proud, border: { share: run.share, role: 'velvet', from: run.first } });
  const built = sc.finish(palette());
  const velvet = Math.fround(palette().velvet?.roughness ?? Number.NaN);
  const { position, index } = built.mesh;
  const rows = new Map<string, readonly [number, number]>();
  for (let t = 0; t < index.length; t += 3) {
    const corners = [index[t], index[t + 1], index[t + 2]].map((v) => v ?? 0);
    if (built.finish[2 * (corners[0] ?? 0)] !== velvet) continue;
    const ys = corners.map((v) => Math.round((position[3 * v + 1] ?? Number.NaN) * 1e6) / 1e6);
    const row = [Math.min(...ys), Math.max(...ys)] as const;
    rows.set(row.join(' '), row);
  }
  return [...rows.values()].sort((p, q) => p[0] - q[0]);
}

/** Each lame's strip the border names, [edge, proud] in `t`: its exposed height's `share` next to its proud edge, as the near form draws it. */
function strips(run: Run): (readonly [number, number])[] {
  const h = (run.to - run.from) / run.count;
  return Array.from({ length: run.count - run.first }, (_, n) => {
    const k = run.first + n;
    const [tucked, proud] = run.proud === 'to' ? [run.from + k * h, run.from + (k + 1) * h] : [run.from + (k + 1) * h, run.from + k * h];
    return [proud - (proud - tucked) * run.share, proud] as const;
  });
}

/** Whether the row [low, high]'s middle lies inside the strip [edge, proud]. */
const holds = ([edge, proud]: readonly [number, number], [low, high]: readonly [number, number]): boolean => ((low + high) / 2 - edge) * ((low + high) / 2 - proud) < 0;

/** The rows of the border's role inside no lame's strip. */
const strays = (run: Run, rows: readonly (readonly [number, number])[]): (readonly [number, number])[] => rows.filter((row) => !strips(run).some((strip) => holds(strip, row)));

/** The lames' strips the border names with no row of its role inside: each a lost stripe. */
const lost = (run: Run, rows: readonly (readonly [number, number])[]): (readonly [number, number])[] => strips(run).filter((strip) => !rows.some((row) => holds(strip, row)));

describe('a run of lames’ border on the far form', () => {
  it('draws its stripes in the lames the border names, each within that lame’s strip along its proud edge', () => {
    for (const first of [0, 1, 3]) {
      for (const proud of ['to', 'from'] as const) {
        for (const [from, to] of [[0, 0.4], [0.4, 0]] as const) {
          const run = { from, to, count: 4, share: 0.35, first, proud };
          const rows = farBorder(run);
          const label = `from ${String(from)} to ${String(to)}, the border from the lame ${String(first)}, the proud edge toward '${proud}'`;
          expect(rows.length, label).toBeGreaterThan(0);
          expect(strays(run, rows), label).toEqual([]);
          expect(lost(run, rows), `${label}: the lames' strips with no stripe`).toEqual([]);
        }
      }
    }
  });

  it('keeps every lame’s stripe the border names, over runs of 2 to 10 lames and 22874’s and 35739’s crinets, and draws none outside them', () => {
    // The crinets (./bard.ts), from the head at 0.985 down to the foot at 0.2, the proud edge toward the foot: 22874's and 35739's.
    const runs: Run[] = [
      { from: 0.985, to: 0.2, count: 10, share: 0.3, first: 0, proud: 'to' },
      { from: 0.985, to: 0.2, count: 8, share: 0.22, first: 0, proud: 'to' },
    ];
    for (const count of [2, 3, 5, 8, 10]) {
      for (const share of [0.22, 0.3, 0.45, 0.6, 0.72]) {
        for (const first of new Set([0, 1, count - 1])) {
          for (const proud of ['to', 'from'] as const) {
            for (const [from, to] of [[0, 0.4], [0.4, 0]] as const) runs.push({ from, to, count, share, first, proud });
          }
        }
      }
    }
    const wrong = runs.flatMap((run) => {
      const rows = farBorder(run);
      const [missing, stray] = [lost(run, rows).length, strays(run, rows).length];
      return missing + stray > 0 ? [`${String(run.count)} lames from ${String(run.from)} to ${String(run.to)} at ${String(run.share)}, from the lame ${String(run.first)}, proud toward '${run.proud}': ${String(missing)} lost, ${String(stray)} astray`] : [];
    });
    expect(runs.length).toBe(282);
    expect(wrong).toEqual([]);
  });

  it('draws 35739’s pauldron’s border, from its third lame of three, where the near form draws it', () => {
    const run = { from: 0.031, to: -0.066, count: 3, share: 0.42, first: 2, proud: 'to' } as const;
    const [strip] = strips(run);
    expect(strip?.map((t) => Math.round(t * 1e6) / 1e6)).toEqual([-0.05242, -0.066]);
    expect(farBorder(run)).toEqual([[-0.066, -0.05242]]);
  });
});
