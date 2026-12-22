/** Fill a fracture with a four-sided patch. The narrow triangles of a
 * fan would make chips on a broken face radiate from its centre. */
import type { Cage } from './cage.js';
import { add, lerp, mad, sub } from './vec.js';
import type { V3 } from './vec.js';

export function fracture(cage: Cage, ring: number[], rim: V3[], centre: V3): void {
  const n = rim.length / 4;
  const index = (i: number): number => (i + 7 * n / 2) % rim.length;
  const p = (i: number): V3 => rim[index(i)] ?? centre;
  const patch = (i: number, j: number): V3 => {
    const u = i / n, v = j / n;
    const vertical = lerp(p(i), p(3 * n - i), v);
    const horizontal = lerp(p(-j), p(n + j), u);
    const top = lerp(p(0), p(n), u), base = lerp(p(3 * n), p(2 * n), u);
    return sub(add(vertical, horizontal), lerp(top, base, v));
  };
  const rise = sub(centre, patch(n / 2, n / 2));
  let prev: number[] = [];
  for (let j = 0; j <= n; j++) {
    const row: number[] = [];
    for (let i = 0; i <= n; i++) {
      const k = j === 0 ? i : i === n ? n + j : j === n ? 3 * n - i : i === 0 ? 4 * n - j : -1;
      const u = i / n, v = j / n;
      row.push(k < 0 ? cage.point(mad(patch(i, j), rise, 16 * u * v * (1 - u) * (1 - v)))
        : ring[index(k)] ?? 0);
      if (i && j) cage.face(prev[i - 1] ?? 0, prev[i] ?? 0, row[i] ?? 0, row[i - 1] ?? 0);
    }
    prev = row;
  }
}
