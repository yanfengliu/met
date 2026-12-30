/** An open folder held at both edges. Work in the plane of the page, across to the other hand, up the fold and out towards the reader. */
import type { V3 } from './skeleton.js';

// The wrists lie 170 mm from the fold. Point both hands 30 degrees up
// the page, then turn the palms in 20 degrees to pinch the two leaves.
const HALF = 170;
const slant = Math.PI / 6, pinch = Math.PI / 9, tilt = 43 * Math.PI / 180;
const c = Math.cos(slant), s = Math.sin(slant), inward = Math.sin(pinch), facing = Math.cos(pinch);
const up = Math.cos(tilt), ahead = Math.sin(tilt);

/** Left hand for stance.ts. Mirror the right hand across the fold. */
export const MAP = {
  wrist: [HALF / 1000, 1.244, 0.368],
  elbow: [0.5, -0.85, -0.2],
  fingers: [-c * facing, s * up - c * inward * ahead, s * ahead + c * inward * up],
  palm: [-inward, facing * ahead, -facing * up],
} as const;

/** Convert the sheet to the right wrist frame in millimetres. The two
 * leaves meet 26 mm behind the edges. Lift the print towards the reader. */
export function page(u: number, v: number, lift: number): V3 {
  const across = HALF + 98 * u, high = 86 + 105 * v, depth = -10 + 26 * (Math.abs(u) - 1) + lift;
  const flat = facing * across - inward * depth;
  return [c * flat + s * high, c * high - s * flat, inward * across + facing * depth];
}
