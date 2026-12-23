/** The sections of the chiton, himation and sandal soles wrap at the centre
 * back. The artist's knots are points on a closed curve in the XZ plane. */
import { cap, curve } from './carve.js';
import type { Out } from './out.js';
import { noise } from './vec.js';
import type { V3 } from './vec.js';

export type Strip = readonly (readonly number[])[];
export type Form = readonly [x: number, y: number, z: number, shade?: number];

export function across(rows: Strip, u: number, column: number): number {
  const n = rows.length;
  const i = Math.floor(u), t = u - i;
  const at = (j: number): number => rows[(i + j + n) % n]?.[column] ?? 0;
  const a = at(-1), b = at(0), c = at(1), d = at(2);
  const v = (c - a) / 2, w = (d - b) / 2;
  return b + t * ((1 - t) * ((1 - t) * v - t * w) + t * (3 - 2 * t) * (c - b));
}

/** Heights of the courses of a carved profile. Slopes stop at the turnover of a fold. */
export function through(rows: Strip, h: number, c: number): number {
  let i = 0;
  while (i + 2 < rows.length && h > (rows[i + 1]?.[0] ?? h)) i++;
  const low = rows[i]?.[0] ?? h;
  return curve(rows, i + (h - low) / ((rows[i + 1]?.[0] ?? low + 1) - low), c);
}

export function rough(x: number, y: number, z: number): number {
  return .79 * noise(x / 14, y / 11, z / 18) + .51 * noise(x / 5, y / 6, z / 4)
    + .36 * noise(x / 2, y / 2, z / 2);
}

/** One continuous wrapped elevation. Its two rims carry the exact same vertices
 * as their closing discs, but a distinct normal where the edge turns abruptly. */
export function skin(o: Out, n: number, steps: number, at: (i: number, j: number) => Form, mids?: readonly [V3, V3]): void {
  const shades = new Float64Array(n * (steps + 1));
  const first = o.grid(n, steps + 1, (i, j) => {
    const [x, y, z, shade] = at(i, j);
    shades[j * n + i] = shade ?? 1;
    return [x, y, z];
  }, {
    wrap: true,
    shade: (i, j) => shades[j * n + i] ?? 1,
  });
  cap(o, first, n, false, mids?.[0]);
  cap(o, first + n * steps, n, true, mids?.[1]);
}
