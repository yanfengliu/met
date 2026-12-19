/**
 * The coarse forms' grid for a plate (./loft.ts `plate`), its rows and columns thinned, keeping every edge between two roles: the far form's from
 * the plate's own lines, so that it draws a plate in as few triangles as its outline and its bands need; the mid form's from the near form's
 * refined grid, `MID_SCALE` times as many, so that it draws a plate in a fraction of the near form's triangles spread where the near form spreads
 * them, smooth-shaded and etched as the near form is, and holds up from the near form's reach out (./far.ts `ARMOUR_REACHES`).
 */
import type { PlateSpec } from './loft.js';
import { ETCHED } from './roles.js';

/** Whether a role function's value is an etched cell's, which keeps the plate's own role (./roles.ts `ETCHED`, `etched`). */
const isEtched = (value: string | null | undefined): value is string => value === ETCHED || (value?.startsWith(`${ETCHED}:`) ?? false);

/** Which of `n` grid lines a thinned grid of at most `max` keeps: evenly spread, the first and last of an open list among them. */
function thinned(n: number, max: number, closed: boolean): Set<number> {
  if (n <= max) return new Set(Array.from({ length: n }, (_, k) => k));
  if (closed) return new Set(Array.from({ length: max }, (_, k) => Math.round((k * n) / max) % n));
  return new Set(Array.from({ length: max }, (_, k) => Math.round((k * (n - 1)) / (max - 1))));
}

/** How many times a plate's far rows and columns (./loft.ts `PlateSpec`) the mid form's grid keeps: 1.5 holds it up from 3 m (work unit 35). */
export const MID_SCALE = 1.5;

/**
 * A coarse form's grid: the grid `ts` by `as` (by default the plate's own lines) thinned to `scale` times its far rows and columns, and every row
 * and column where one cell's role differs from its neighbour's, so that a band (or a gilt or leather run) keeps its edges and, on the far form, is
 * drawn as a stripe of its own tone (Sculpt: far bands); with `mean`, an etched cell counts as the plate's own, so that a band keeps no line of
 * its own and is drawn as its mean tone (`meanBands`).
 */
export function farGrid(spec: PlateSpec, wrap: boolean, ts: readonly number[] = spec.ts, as: readonly number[] = spec.as, scale = 1, mean = false): readonly [readonly number[], readonly number[]] {
  const nt = ts.length;
  const na = as.length;
  const rows = thinned(nt, Math.round((spec.farRows ?? 4) * scale), false);
  const columns = thinned(na, Math.round((spec.farColumns ?? (wrap ? 8 : 6)) * scale), wrap);
  const role = spec.role;
  if (role !== undefined && nt >= 2 && na >= 2) {
    const middle = (list: readonly number[], k: number, closing: boolean): number => {
      const a = list[k] ?? 0;
      const b = closing && k === list.length - 1 ? (list[0] ?? 0) + 2 * Math.PI : (list[k + 1] ?? a);
      return (a + b) / 2;
    };
    const across = wrap ? na : na - 1;
    const name = (value: string | null | undefined): string => String(mean && isEtched(value) ? undefined : value);
    const names = Array.from({ length: nt - 1 }, (_, j) => Array.from({ length: across }, (_, i) => name(role(middle(ts, j, false), middle(as, i, wrap)))));
    for (let j = 1; j < nt - 1; j++) if (names[j - 1]?.some((name, i) => name !== names[j]?.[i]) === true) rows.add(j);
    for (let i = wrap ? 0 : 1; i < (wrap ? na : na - 1); i++) if (names.some((row) => row[(i - 1 + across) % across] !== row[i])) columns.add(i);
  }
  const ordered = (set: Set<number>, list: readonly number[]): number[] => [...set].sort((p, q) => p - q).map((k) => list[k] ?? 0);
  return [ordered(rows, ts), ordered(columns, as)];
}

/** A far grid cell's role, the share of its plate's own role that the bands cover, and the ornament covering most of it. */
interface Cell {
  readonly role: string | null | undefined;
  readonly cover: number;
  readonly ornament: string;
}

/** A far grid's cells and corners with its plate's etched bands drawn as their mean tone (`meanBands`). */
export interface MeanBands {
  readonly role: (i: number, j: number) => string | null | undefined;
  readonly cover: (i: number, j: number) => readonly [number, string] | undefined;
}

/**
 * The far grid `ts` by `as` (`farGrid` with `mean`, its lines among the plate's own) with the plate's etched bands drawn as their mean tone, read
 * on the plate's own grid (`spec.ts` by `spec.as`) by parameter area: each cell's role the one most of it has, an etched cell counting as the
 * plate's own; and at each corner, over the cells of the plate's own role round it, the share the bands cover and the ornament covering most.
 * Sculpt blends a corner of the plate's own role toward its far band's tone (./roles.ts `FAR_BAND`) by that share (Sculpt `meanBands`).
 */
export function meanBands(spec: PlateSpec, wrap: boolean, ts: readonly number[], as: readonly number[]): MeanBands {
  const role = spec.role ?? (() => undefined);
  const [fts, fas] = [spec.ts, spec.as];
  const aOf = (k: number): number => (k >= fas.length ? (fas[k - fas.length] ?? 0) + 2 * Math.PI : (fas[k] ?? 0));
  const rowAt = ts.map((t) => fts.indexOf(t));
  const columnAt = as.map((a) => fas.indexOf(a));
  if ([...rowAt, ...columnAt].includes(-1)) throw new Error('meanBands: the far grid\'s lines must be among the plate\'s own');
  const cells = wrap ? as.length : as.length - 1;
  const grid: Cell[][] = rowAt.slice(0, -1).map((r0, j) => Array.from({ length: cells }, (_, i): Cell => {
    const r1 = rowAt[j + 1] ?? r0;
    const c0 = columnAt[i] ?? 0;
    const c1 = i + 1 < as.length ? (columnAt[i + 1] ?? c0) : (columnAt[0] ?? 0) + fas.length;
    const areas = new Map<string | null | undefined, number>();
    const ornaments = new Map<string, number>();
    let [own, etched] = [0, 0];
    for (let fj = r0; fj < r1; fj++) {
      for (let fi = c0; fi < c1; fi++) {
        // Its size whichever way the plate's lines run: a plate's rows, or its columns, may run downward.
        const area = Math.abs(((fts[fj + 1] ?? 0) - (fts[fj] ?? 0)) * (aOf(fi + 1) - aOf(fi)));
        const value = role(((fts[fj] ?? 0) + (fts[fj + 1] ?? 0)) / 2, (aOf(fi) + aOf(fi + 1)) / 2);
        const named = isEtched(value) ? undefined : value;
        areas.set(named, (areas.get(named) ?? 0) + area);
        if (named === undefined) own += area;
        if (isEtched(value)) {
          etched += area;
          const [, , ornament = 'run'] = value.split(':');
          ornaments.set(ornament, (ornaments.get(ornament) ?? 0) + area);
        }
      }
    }
    const most = <K>(map: Map<K, number>, none: K): K => [...map].reduce<[K, number]>((best, entry) => (entry[1] > best[1] ? entry : best), [none, -1])[0];
    return { role: most(areas, undefined), cover: own > 0 ? etched / own : 0, ornament: most(ornaments, 'run') };
  }));
  return {
    role: (i, j) => grid[j]?.[i]?.role,
    cover: (i, j) => {
      const round = [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].map(([ci = 0, cj = 0]) => grid[cj]?.[wrap ? (ci + cells) % cells : ci]).filter((c): c is Cell => c !== undefined && c.role === undefined);
      const [share, best] = round.reduce<[number, Cell | undefined]>(([sum, top], c) => [sum + c.cover, top === undefined || c.cover > top.cover ? c : top], [0, undefined]);
      return best === undefined || best.cover === 0 ? undefined : [share / round.length, best.ornament];
    },
  };
}
