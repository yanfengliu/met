/**
 * The Medieval Sculpture Hall's electric light. docs/research/interior-images.md #72 shows white tracks up the west jambs of the clerestory's windows, each
 * with a few small spotlights turned down into the nave, and points of light under the aisles' ceilings; #P8 shows the statues and the walls below 5 m warm
 * and brighter than the daylight leaves them, the vault pale. The lumens are estimates. ./medieval-fittings.ts draws the fittings from the same places.
 */
import type { Lamp } from '../lamps.js';
import { L1, VAUX_HALL_EAST_Z, VAUX_HALL_WEST_Z } from './constants.js';
import { FACE, MIDDLES, STRETCH, WINDOW } from './medieval-dims.js';

/** A track's place on each window's west jamb, its ends' heights, and its spotlights' heights, over the hall's floor. */
export const TRACK = { off: WINDOW.reveal - 0.1, x: FACE + 0.1, foot: 11.3, top: 14.6, spots: [11.75, 12.2, 12.75] } as const;
export const TRACKS: readonly (readonly [x: number, z: number, side: 1 | -1])[] = MIDDLES.flatMap((z) => ([1, -1] as const).map((side) => [side * TRACK.x, z - STRETCH * TRACK.off, side] as const));

/** The aisles' spotlights, two to a bay, under their ceiling. */
export const AISLE_SPOTS: readonly (readonly [x: number, z: number])[] = MIDDLES.flatMap((z) => [-1.43, 1.43].flatMap((o) => [[-10.4, z + o], [10.4, z + o]] as const));
export const AISLE_SPOT_Y = L1 + 6.0;

const WARM = '#ffd298';
export const MEDIEVAL_HALL_LAMPS: readonly Lamp[] = [
  // A track's lamps cross the nave to the arches and the floor opposite.
  ...TRACKS.map(([x, z, side]): Lamp => ({ x: x - side * 0.2, y: L1 + 12.3, z: z + 0.1, colour: WARM, lumens: 4600, radius: 0.08, aim: [-side * 3.5, L1 + 1, z + 1], angle: 0.55 })),
  // The end tracks' uppermost cans light the end walls beside the doorways, the warmest places in both photographs.
  ...TRACKS.filter((_, k) => k < 2 || k >= TRACKS.length - 2).map(([x, z, side], k): Lamp =>
    ({ x: x - side * 0.2, y: L1 + 12.8, z: z + 0.1, colour: WARM, lumens: 2200, radius: 0.05, aim: [side * 2.9, L1 + 2.6, k < 2 ? VAUX_HALL_WEST_Z : VAUX_HALL_EAST_Z], angle: 0.4 })),
  // The aisles' wash their outer walls and the statues in the arches by turns.
  ...AISLE_SPOTS.map(([x, z], k): Lamp => ({ x, y: AISLE_SPOT_Y - 0.12, z, colour: WARM, lumens: 2000, radius: 0.05, aim: Math.floor(k / 2) % 2 === 0 ? [Math.sign(x) * 7, L1 + 1.7, z - 1.2] : [Math.sign(x) * 13.6, L1 + 2.6, z], angle: 0.7 })),
  // Two more at each end of an aisle for the foot of its end wall, warm in both photographs under a dark hanging.
  ...[-1, 1].flatMap((side) => ([[VAUX_HALL_WEST_Z, 1], [VAUX_HALL_EAST_Z, -1]] as const).flatMap(([end, into]) => [9.6, 12].map((x): Lamp =>
    ({ x: side * x, y: AISLE_SPOT_Y - 0.12, z: end + into * 1.7, colour: WARM, lumens: 1400, radius: 0.05, aim: [side * x, L1 + 1.1, end], angle: 0.5 })))),
];
