/** Things a figure stands on or holds: bases, stumps, struts, a club, a lion's skin. Worker-safe. */
import type { Field, MassOptions } from '../sculpture/field.js';
import { basisFrom, noise, sub } from '../sculpture/vec.js';
import type { V3 } from '../sculpture/vec.js';
import { bark } from './cloth.js';

const UP: V3 = [0, 1, 0];
const FRONT: V3 = [0, 0, 1];
/** A mason's hewn edge. */
const hewn = (x: number, y: number, z: number): number => 0.005 * noise(x * 19, y * 23, z * 19) + 0.002 * noise(x * 70, y * 70, z * 70);

/** An oval base with its top at the ground, or at `top`: a slab whose corners are taken off. */
export function oval(f: Field, x: number, z: number, rx: number, rz: number, high: number, top = 0): void {
  const least = Math.min(rx, rz);
  const disp = (a: number, b: number, c: number): number => {
    const u = Math.abs((a - x) / rx), v = Math.abs((c - z) / rz);
    return (b > top - 0.004 || b < top + 0.004 - high ? 0 : hewn(a, b, c)) - 1.2 * Math.max(0, (u ** 2.2 + v ** 2.2) ** (1 / 2.2) - 1) * least;
  };
  f.box([x, top - high / 2, z], [rx, high / 2, rz], undefined, 0.004, { disp, reach: 0.46 * least });
}

/** A square-cut base likewise. */
export function slab(f: Field, x: number, z: number, hx: number, hz: number, high: number): void {
  f.box([x, -high / 2, z], [hx, high / 2, hz], undefined, 0.004, { disp: (a, b, c) => (b > -0.004 ? 0 : hewn(a, b, c)), reach: 0.012 });
}

/** A straight round bar, thick at `a` and at `b`. */
export function rod(f: Field, a: V3, b: V3, ra: number, rb: number, o: MassOptions = {}): void {
  f.cone(a, b, [ra, ra], [rb, rb], basisFrom(sub(b, a), Math.abs(sub(b, a)[2]) > 0.8 * Math.hypot(...sub(b, a)) ? UP : FRONT), o);
}

/** A run of bars through `points`, their joints rounded into each other. */
export function chain(f: Field, points: readonly V3[], radii: readonly number[], o: MassOptions = {}): void {
  for (let i = 1; i < points.length; i += 1) rod(f, points[i - 1] ?? UP, points[i] ?? UP, radii[i - 1] ?? 0.01, radii[i] ?? 0.01, { k: 0.02, ...o });
}

/** The tree stump that carries a marble's weight. */
export function stump(f: Field, foot: V3, top: V3, ra: number, rb: number, seed = 0): void {
  rod(f, [foot[0], foot[1] + ra, foot[2]], top, ra, rb, { k: 0.03, disp: bark(seed), reach: 0.02 });
  f.cone([foot[0], foot[1] + 0.07, foot[2]], [foot[0] + (top[0] - foot[0]) * 0.12, foot[1] + 0.15, foot[2] + (top[2] - foot[2]) * 0.12], [ra * 1.3, ra * 1.2], [ra * 0.8, ra * 0.8], basisFrom(UP, FRONT), { k: 0.05, disp: bark(seed + 3), reach: 0.02 });
  // A lopped branch.
  const m: V3 = [foot[0] + (top[0] - foot[0]) * 0.62, foot[1] + (top[1] - foot[1]) * 0.62, foot[2] + (top[2] - foot[2]) * 0.62];
  rod(f, m, [m[0] + 0.05, m[1] + 0.06, m[2] + 0.07], 0.036, 0.027, { k: 0.02, disp: bark(seed + 5), reach: 0.02 });
}

/** The strut a copyist left between two parts. */
export const strut = (f: Field, a: V3, b: V3, r = 0.017): void => { rod(f, a, b, r, r, { k: 0.012, disp: hewn, reach: 0.01 }); };

/** Fur: long tufts that lie down along `way`, `size` across. */
export const fur = (way: V3, high = 0.007, size = 0.035): ((x: number, y: number, z: number) => number) => (x, y, z) => {
  const s = way[0] * x + way[1] * y + way[2] * z;
  const a = (x - way[0] * s) / size, b = (y - way[1] * s) / size, c = (z - way[2] * s) / size;
  const u = noise(a + 3, b, c + s * 5), t = s / (size * 2.6) + 1.6 * u;
  const step = t - Math.floor(t);
  return high * (0.75 * step * (1 - step ** 6) - 0.35 + 0.55 * noise(a * 2.2, b * 2.2 + s * 7, c * 2.2));
};

/** A lion's paw that hangs from `a` to `b`, with its toes. */
export function paw(f: Field, a: V3, b: V3, r: number): void {
  const o: MassOptions = { k: 0.012, disp: fur([0, -1, 0], 0.005), reach: 0.01 };
  rod(f, a, b, r * 0.8, r, o);
  const m = basisFrom(sub(b, a), FRONT);
  for (let i = -1; i <= 1; i += 1) f.ellipsoid([b[0] + m[0][0] * i * r * 0.72, b[1] - r * 0.95, b[2] + 0.35 * r], [r * 0.4, r * 0.62, r * 0.5], m, { k: 0.004 });
}

/** The mask of a lion's skin at `c`, `s` high and facing `front`: skull, muzzle, brows and ears out of the tufts of the mane. */
export function mask(f: Field, c: V3, front: V3, s: number): void {
  const m = basisFrom(UP, front);
  const at = (x: number, y: number, z: number): V3 => [0, 1, 2].map((i) => (c[i] ?? 0) + s * (x * (m[0][i] ?? 0) + y * (m[1][i] ?? 0) + z * (m[2][i] ?? 0))) as unknown as V3;
  const mass = (p: V3, x: number, y: number, z: number, o: MassOptions): void => { f.ellipsoid(p, [s * x, s * y, s * z], m, o); };
  mass(at(0, -0.02, -0.06), 0.42, 0.5, 0.2, { k: 0.02, disp: fur([0, -1, 0], 0.009, 0.026), reach: 0.016 });
  mass(at(0, 0.1, 0.1), 0.25, 0.27, 0.2, { k: 0.01 });
  mass(at(0, -0.16, 0.28), 0.15, 0.13, 0.16, { k: 0.012 });
  mass(at(0, -0.05, 0.34), 0.075, 0.06, 0.12, { k: 0.01 });
  for (const side of [-1, 1]) {
    mass(at(0.12 * side, 0.09, 0.27), 0.1, 0.045, 0.06, { k: 0.006 });
    mass(at(0.07 * side, -0.2, 0.36), 0.07, 0.07, 0.07, { k: 0.004 });
    mass(at(0.28 * side, 0.36, 0.05), 0.1, 0.11, 0.06, { k: 0.006 });
  }
}
