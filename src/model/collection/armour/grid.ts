/**
 * The coarse forms' grid for a plate (./loft.ts `plate`), its rows and columns thinned, keeping every edge between two roles: the far form's from
 * the plate's own lines, so that it draws a plate in as few triangles as its outline and its bands need; the mid form's from the near form's
 * refined grid, `MID_SCALE` times as many, so that it draws a plate in a fraction of the near form's triangles spread where the near form spreads
 * them, smooth-shaded and etched as the near form is, and holds up from the near form's reach out (./far.ts `ARMOUR_REACHES`).
 */
import type { PlateSpec } from './loft.js';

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
 * drawn as a stripe of its own tone (Sculpt: far bands).
 */
export function farGrid(spec: PlateSpec, wrap: boolean, ts: readonly number[] = spec.ts, as: readonly number[] = spec.as, scale = 1): readonly [readonly number[], readonly number[]] {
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
    const names = Array.from({ length: nt - 1 }, (_, j) => Array.from({ length: across }, (_, i) => String(role(middle(ts, j, false), middle(as, i, wrap)))));
    for (let j = 1; j < nt - 1; j++) if (names[j - 1]?.some((name, i) => name !== names[j]?.[i]) === true) rows.add(j);
    for (let i = wrap ? 0 : 1; i < (wrap ? na : na - 1); i++) if (names.some((row) => row[(i - 1 + across) % across] !== row[i])) columns.add(i);
  }
  const ordered = (set: Set<number>, list: readonly number[]): number[] => [...set].sort((p, q) => p - q).map((k) => list[k] ?? 0);
  return [ordered(rows, ts), ordered(columns, as)];
}
