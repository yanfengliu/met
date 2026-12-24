/**
 * The block the seated king is cut from one stone with (./hall-king.ts): a seat that rises in one hollow curve into a low back, and the pillar up his spine. P1 sees
 * it from behind and P2 from its front left (docs/research/interior.md, The Great Hall): the back's upper part stands a finger proud of the lower, both its
 * corners are broken off, and so is the seat's front edge by his left leg, in chips. In his own metres. Worker-safe.
 */
import { snap } from '../collection/roman/body.js';
import { CARVE, CLIP } from '../collection/sculpture/field.js';
import type { Field } from '../collection/sculpture/field.js';
import { basisFrom, noise, smooth } from '../collection/sculpture/vec.js';
import type { V3 } from '../collection/sculpture/vec.js';

/** Half the block's width; the heights of its foot, of the seat, of its low back, of the step under the back's upper part and of the pillar's top; half the pillar's width; how deep the back, the step, the pillar and the whole are. */
export const SEAT = { half: 0.525, foot: 0.22, high: 1.128, back: 1.395, step: 1.035, top: 2.102, pillar: 0.187, deep: 0.1, set: 0.03, spine: 0.23, front: 1.03 } as const;
/** The hollow curve from the seat to the back: its radius. */
const HOLLOW = 0.24;
/** The broken corners: a point of each face, the way it looks, how far it runs, and how rough its stone is. */
const CORNERS: readonly (readonly [at: V3, way: V3, r: number])[] = [[[0.503, 1.35, 0.05], [0.86, 0.5, 0.12], 0.13], [[-0.462, 1.352, 0.05], [-0.7, 0.7, 0.1], 0.17], [[-0.468, 1.07, 0.015], [-0.45, -0.75, -0.48], 0.1]];
/** The chipped edge by his left leg. */
const EDGE: V3 = [SEAT.half - 0.013, 0.68, SEAT.front - 0.015];
const chips = (x: number, y: number, z: number): number => 0.016 * noise(x * 9, y * 11.3 + 2, z * 9) + 0.012 * noise(x * 23, y * 27, z * 23 + 5) - 0.007;

/** How much of the stone at a place is broken face, not polish: 0 to 1, for a face that looks along `n`. */
export function rawSeat(p: V3, n: V3): number {
  const [x, y, z] = p;
  if (z > SEAT.front + 0.01 || y > SEAT.back + 0.02) return 0;
  const edge = x > SEAT.half - 0.05 && z > SEAT.front - 0.055 && y < SEAT.high + 0.01 ? smooth(0.12, 0.3, Math.min(n[0], n[2])) : 0;
  const corner = Math.max(...CORNERS.map(([at, way, r]) => {
    const near = Math.hypot(x - at[0], y - at[1], z - at[2]), l = Math.hypot(...way);
    return smooth(r * 1.15, r * 0.8, near) * smooth(0.72, 0.9, (n[0] * way[0] + n[1] * way[1] + n[2] * way[2]) / l);
  }));
  return Math.max(edge, corner);
}

export function seat(f: Field): void {
  const { half, foot, high, back, step, top, pillar, deep, set, spine, front } = SEAT;
  // The sides are left as the chisel dressed them; the front and the back, which carry the signs, are smooth.
  const dressed = (x: number, y: number, z: number): number => Math.abs(x) < half - 0.02 ? 0 : 0.004 * noise(x, y * 2.3, z * 17) + 0.003 * noise(x, y * 9, z * 31 + 3) - 0.002;
  f.box([0, (back + foot - 0.1) / 2, front / 2], [half, (back - foot + 0.1) / 2, front / 2], undefined, 0.007, { disp: dressed, reach: 0.012 });
  const [far, over] = [0.8, 1.9];
  f.box([0, (high + over) / 2, (deep + HOLLOW + 1.4) / 2], [far, (over - high) / 2, (1.4 - deep - HOLLOW) / 2], undefined, 0, { op: CARVE, k: 0.006 });
  f.cone([-far, high + HOLLOW, deep + HOLLOW], [far, high + HOLLOW, deep + HOLLOW], [HOLLOW, HOLLOW], [HOLLOW, HOLLOW], basisFrom([1, 0, 0], [0, 0, 1]), { op: CARVE, k: 0.004 });
  f.box([0, (high + HOLLOW + over) / 2, (deep + 1.4) / 2], [far, (over - high - HOLLOW) / 2, (1.4 - deep) / 2], undefined, 0, { op: CARVE, k: 0.004 });
  f.box([0, step / 2 - 0.1, set - 0.3], [far, step / 2 + 0.1, 0.3], undefined, 0, { op: CARVE });
  for (const [at, way, r] of CORNERS) snap(f, at, way, r);
  f.half(EDGE, basisFrom([1, 0, 1], [0, 1, 0]), { op: CLIP, disp: chips, reach: 0.03 }, { c: [half, 0.66, front], r: 0.56 });
  f.box([0, (top + high) / 2, spine / 2], [pillar, (top - high) / 2, spine / 2], undefined, 0.005, {});
}

