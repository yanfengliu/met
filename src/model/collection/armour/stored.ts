/**
 * Values as a detailed form stores them, for the tests the kit makes on them (review 2 of work unit 35, F0). Chrome's V8 rounds `Math.sin`, `cos`,
 * `exp`, `atan2` and `acos` otherwise than Node's in the last place of a float64 on some inputs. A float32 hides that place in a position, so a test
 * made on positions rounded to float32 comes out alike in both, where one made on float64 may not: a cell square in its plane has two equal
 * diagonals, and in float64 either may be the shorter. Near 0 a float32 keeps that place, so a normal's components are stored to a fixed step.
 * tests/e2e/detail.spec.ts holds the armours' forms in Chrome to the digests Node builds (./digests-testing.ts).
 */
import type { Vector3 } from './vec.js';

/** The squared distance between two points rounded to float32, as the form stores a position. */
export function storedDistanceSq(p: Vector3, q: Vector3): number {
  const x = Math.fround(p.x) - Math.fround(q.x);
  const y = Math.fround(p.y) - Math.fround(q.y);
  const z = Math.fround(p.z) - Math.fround(q.z);
  return x * x + y * y + z * z;
}

/**
 * A unit normal's component as the form stores it: to 2^-24, a float32's step near 1. A side upright in exact arithmetic has a normal 4e-17 from
 * level in one engine and level in the other, which a float32 would keep. −0 is stored as 0, whose bytes differ.
 */
export function storedNormal(c: number): number {
  const q = Math.round(c * 16_777_216) / 16_777_216;
  return q === 0 ? 0 : q;
}
