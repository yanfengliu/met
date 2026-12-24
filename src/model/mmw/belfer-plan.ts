/**
 * The Belfer Court's plan, which ./roman-belfer.ts builds and the light bake reads (src/model/lamps.ts): the room between its walls' faces, its three bays, and the
 * lamps on the tracks of its ceiling, two tracks to a bay. They have the colour of the other Roman galleries' (./roman-lamps.ts): of two photographs that look in from
 * the hall one shows its walls less golden than the hall's columns, the other more (docs/research/interior.md P1, interior-images.md #157). How many there are and
 * where they turn is a choice.
 */
import { HALL_END_WALL_X, PARTITION_T } from '../hunt/dims.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import type { Lamp } from '../lamps.js';

/** The room between its walls' faces, and the undersides of the slab over it. */
export const SOUTH = -45.6 + PARTITION_T / 2;
export const NORTH = -HALL_END_WALL_X;
export const WEST = -32.05;
export const EAST = -3.2;
export const TOP = 10.52;
/** The two lines between the bays (the floor map). */
export const LINES = [-21.6, -13.65] as const;
export const RIBS = { half: 0.22, deep: 0.3 } as const;

/** Each bay between its walls or beams, and the middle between its two rows of panels. */
export const BELFER_BAYS = ([[WEST, LINES[0]], [LINES[0], LINES[1]], [LINES[1], EAST]] as const).map(([a, b]) => {
  const [z0, z1] = [a === WEST ? a : a + 0.3, b === EAST ? b : b - 0.3];
  return { z0, z1, cross: (z0 + z1) / 2 };
});

/** The tracks: one down the middle of each row of panels, and the side its bay's edge lies on. */
export const BELFER_TRACKS: readonly { readonly z: number; readonly side: 1 | -1; readonly edge: number }[] = BELFER_BAYS.flatMap(({ z0, z1, cross }) => [
  { z: (z0 + 0.35 + cross - RIBS.half) / 2, side: -1 as const, edge: z0 },
  { z: (cross + RIBS.half + z1 - 0.35) / 2, side: 1 as const, edge: z1 },
]);

/** Six lamps to a track: two turned to the south wall, one to the north, and those between by turns to the wall along the bay, where there is one, and to the floor. */
export const BELFER_LAMPS: readonly Lamp[] = BELFER_TRACKS.flatMap(({ z, side, edge }) => Array.from({ length: 6 }, (_, i): Lamp => {
  const x = SOUTH + 2.1 + i * 1.92;
  const walled = edge === WEST || edge === EAST;
  const aim: readonly [number, number, number] = i < 2 ? [SOUTH, MAIN_FLOOR_Y + 2.4 - 0.7 * i, z + side * (0.5 - i)]
    : i === 5 ? [NORTH, MAIN_FLOOR_Y + 1.9, z - side * 0.4]
    : walled && i !== 3 ? [x, MAIN_FLOOR_Y + 1.8, edge] : [x + 0.6 * (i - 3), MAIN_FLOOR_Y + 0.6, z - side * 1.1];
  return { x, y: TOP - RIBS.deep - 0.15, z, colour: '#ffdcae', lumens: 1250, radius: 0.04, aim, angle: 0.5 };
}));
