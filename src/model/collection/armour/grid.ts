/**
 * The far form's grid for a plate (./loft.ts `plate`): its rows and columns thinned, keeping every edge between two roles, so that the far level
 * draws a plate as few triangles as its outline and its bands need.
 */
import type { PlateSpec } from './loft.js';

/** Which of `n` grid lines a thinned grid of at most `max` keeps: evenly spread, the first and last of an open list among them. */
function thinned(n: number, max: number, closed: boolean): Set<number> {
  if (n <= max) return new Set(Array.from({ length: n }, (_, k) => k));
  if (closed) return new Set(Array.from({ length: max }, (_, k) => Math.round((k * n) / max) % n));
  return new Set(Array.from({ length: max }, (_, k) => Math.round((k * (n - 1)) / (max - 1))));
}

/**
 * The far form's grid: the plate's outline thinned to its far rows and columns, and every row and column where one cell's role differs from its
 * neighbour's, so that a band (or a gilt or leather run) keeps its edges and is drawn as a stripe of its own tone (Sculpt: far bands).
 */
export function farGrid(spec: PlateSpec, wrap: boolean): readonly [readonly number[], readonly number[]] {
  const nt = spec.ts.length;
  const na = spec.as.length;
  const rows = thinned(nt, spec.farRows ?? 4, false);
  const columns = thinned(na, spec.farColumns ?? (wrap ? 8 : 6), wrap);
  const role = spec.role;
  if (role !== undefined && nt >= 2 && na >= 2) {
    const middle = (list: readonly number[], k: number, closing: boolean): number => {
      const a = list[k] ?? 0;
      const b = closing && k === list.length - 1 ? (list[0] ?? 0) + 2 * Math.PI : (list[k + 1] ?? a);
      return (a + b) / 2;
    };
    const across = wrap ? na : na - 1;
    const names = Array.from({ length: nt - 1 }, (_, j) => Array.from({ length: across }, (_, i) => String(role(middle(spec.ts, j, false), middle(spec.as, i, wrap)))));
    for (let j = 1; j < nt - 1; j++) if (names[j - 1]?.some((name, i) => name !== names[j]?.[i]) === true) rows.add(j);
    for (let i = wrap ? 0 : 1; i < (wrap ? na : na - 1); i++) if (names.some((row) => row[(i - 1 + across) % across] !== row[i])) columns.add(i);
  }
  const ordered = (set: Set<number>, list: readonly number[]): number[] => [...set].sort((p, q) => p - q).map((k) => list[k] ?? 0);
  return [ordered(rows, spec.ts), ordered(columns, spec.as)];
}
