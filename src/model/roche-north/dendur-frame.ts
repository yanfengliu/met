/**
 * The temple's own frame (dendur.md, The measured ruin): `u` north, `y` up and `v` east in metres from the foot of the wall's south-east arris, the lean of its walls,
 * the beds of its courses and the planes its faces lie in. The planes run `u` and `v` themselves, but on the north flank's front, where `w` runs in from the corner.
 */
import type { Point } from './dendur-outline.js';
import type { Plane } from './dendur-stones.js';
import { TEMPLE_WIDTH } from './plan.js';

/** How far the walls lean in for each metre of height: the long sides 3.3°, the front 2.9°. */
export const SIDE_BATTER = 0.0577;
export const FRONT_BATTER = 0.0507;
/** The beds of the wall's courses; the ninth is the underside of the architrave. */
export const BEDS = [0, 0.472, 0.948, 1.385, 1.838, 2.312, 2.785, 3.268, 3.86] as const;
/** The torus over the architrave, and its top, where the cornice stood. */
export const TORUS = { y0: 4.272, y1: 4.36, out: 0.045 } as const;
/** The walls are 0.98 m thick, in two skins along the porch; the antae reach up to 0.84 m back, the porch 3.85 m, under a ceiling as high as the torus (DT563). */
export const WALL = 0.98;
export const SKIN = 0.42;
export const ANTA_DEPTH = 0.84;
export const PORCH = -3.85;
export const PORCH_CEILING = 4.335;
/** The rooms behind it: where the first begins, the front of the wall between the two, and the end of the second (DT563). */
export const ROOMS = { first: PORCH - 0.7, second: -7.45, end: -10 } as const;
/** The side door in the south wall: from and to outside (P4), its head, and the east side of the wider passage behind it, whose west side is the porch's back wall (DT563). */
export const DOOR = { from: -3.73, to: -3.25, head: 1.86, inner: -2.95 } as const;
const W = TEMPLE_WIDTH;

export const FRONT: Plane = { place: (u, y, d) => [u, y, -FRONT_BATTER * y - d] };

/** One long side of the temple with the anta before it. `w` runs in from the corner on the front, so the north side is the south's mirror. */
export interface Flank {
  readonly wall: Plane;
  readonly front: Plane;
  readonly inner: Plane;
  /** The anta's inner edge, and how far back each of its courses reaches: their rear arrises are broken away, most at the foot (DT563). */
  readonly anta: number;
  readonly deep: readonly number[];
}
export const SOUTH: Flank = {
  wall: { place: (v, y, d) => [SIDE_BATTER * y + d, y, v] },
  front: FRONT,
  inner: { mirror: true, place: (v, y, d) => [WALL - d, y, v] },
  anta: 1.185,
  deep: [0.56, 0.55, 0.62, 0.68, 0.8, 0.7, 0.62, ANTA_DEPTH],
};
export const NORTH: Flank = {
  wall: { mirror: true, place: (v, y, d) => [W - SIDE_BATTER * y - d, y, v] },
  front: { mirror: true, place: (w, y, d) => [W - w, y, -FRONT_BATTER * y - d] },
  inner: { place: (v, y, d) => [W - WALL + d, y, v] },
  anta: 1.197,
  deep: [0.6, 0.62, 0.6, 0.66, 0.64, 0.6, 0.65, 0.72],
};

/** A torus's section from `y0` to `y1`: a half round that stands `out` metres out of the wall. */
export function halfRound(y0: number, y1: number, out: number): Point[] {
  return [[-0.02, y0], ...[0, 1, 2, 3, 4, 5, 6].map((k): Point => [out * Math.sin((Math.PI * k) / 6), y0 + ((y1 - y0) * (1 - Math.cos((Math.PI * k) / 6))) / 2]), [-0.02, y1]];
}

/** A cavetto's section from `y0` to `y1`, `out` metres out at its head under a square fillet, with its foot `back` metres inside the wall. */
export function cavetto(y0: number, y1: number, out: number, back: number): Point[] {
  const head = y1 - 0.2 * (y1 - y0);
  const curve = [0, 0.3, 0.55, 0.78, 0.93, 1].map((t): Point => [out * t ** 2.4, y0 + (head - y0) * t]);
  return [[-back, y0], [0, y0], ...curve.slice(1), [out + 0.02, head], [out + 0.02, y1], [-back, y1]];
}
