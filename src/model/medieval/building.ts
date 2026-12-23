/**
 * What the medieval rooms take from the building round them, reckoned as its own modules do (../core/vaux-arch.ts, ../core/vaux-east.ts, ../core/vaux-sides.ts,
 * ../hunt/stair-galleries.ts): those load three.js, and a helper that draws the rooms may not (./pen.ts). ./pen.test.ts holds the two equal.
 */
import { HALL_PIER_Z, L1, VAUX_ARCH_SPAN, VAUX_ARCH_SPRING, VAUX_BAY, VAUX_IMPOST, VAUX_INNER_ORDER } from '../core/constants.js';
import type { P2 } from './pen.js';

/** An 1880 arch's clear width, and the underside of its lintel, world Y. */
export const CLEAR = VAUX_ARCH_SPAN - 2 * VAUX_INNER_ORDER;
export const LINTEL_Y = L1 + VAUX_ARCH_SPRING - VAUX_IMPOST;
/** World X of the ways from gallery 304 into 300 and 301, on the side `s` of the axis. */
export function eastCorridor(s: 1 | -1): P2 {
  const [outer, inner] = [VAUX_BAY + CLEAR / 2, VAUX_BAY + CLEAR / 2 - 1.78];
  return s > 0 ? [inner, outer] : [-outer, -inner];
}
/** The middle of the doors in gallery 304's end walls, in the first bay east of the hall's. */
export const SIDE_WAY_Z = HALL_PIER_Z[6] + (HALL_PIER_Z[6] - HALL_PIER_Z[0]) / 12;
/** The doors in the long rooms' outer walls, from and to in Z, and their heads over the main floor. */
export const SIDE_DOORS: readonly P2[] = [[-63.63, -61.85], [-40.33, -38.56], [-36.58, -34.25]];
export const DOOR_HEAD = 2.75;
