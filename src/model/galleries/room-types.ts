/** The plan of the galleries' rooms as scripts/met-rooms.ts writes it (room-plan.ts): what the building leaves of each room, and the walls that complete it. */

/** One bench, in metres. The placement, joinery and floor shadow all read these sizes. */
export const BENCH = { length: 2.3, depth: 0.48, height: 0.455, thick: 0.05, leg: 0.085, inset: 0.45, in: 0.05 } as const;

/** The step that builds them, which the survey leaves out of the building it measures. */
export const ROOMS_STEP = 'gallery-rooms';
/** A wall built on a line of the map, which draws no thickness: as thick as the picture galleries' partitions (E). */
export const THICK = 0.4;
/** A room's ceiling hangs at least this far over the heads of its windows. */
export const OVER_WINDOWS = 0.35;

/** The world axis a wall keeps constant: a wall of 'x' stands at one X and runs along Z. */
export type Axis = 'x' | 'z';

/**
 * A rectangle of a room: [x0, z0, x1, z1], the height that is free over its floor, and for each side in the order x0, z0, x1, z1 how far inside it the wall's
 * face stands, in centimetres, or −1 where the room goes on past it.
 */
export type Part = readonly [x0: number, z0: number, x1: number, z1: number, clear: number, sides: readonly [number, number, number, number]];

/** The faces of a part's walls: where its ceiling's mouldings begin. */
export const facesOf = ([x0, z0, x1, z1, , sides]: Part): [x0: number, z0: number, x1: number, z1: number] => {
  const at = (k: 0 | 1 | 2 | 3): number => Math.max(0, sides[k]) / 100;
  return [x0 + at(0), z0 + at(1), x1 - at(2), z1 - at(3)];
};

/** One gallery: its number, its floor's height and its rectangles. */
export type RoomPlan = readonly [name: string, floor: number, parts: readonly Part[]];

/**
 * A wall that stands on a line of the map: the room toward less X (or Z) and the one toward more, '' for none that is finished here; the rooms its two ends
 * look into; the height that is free before each of its faces, 0 for one that masonry covers; its doors.
 */
export type Partition = readonly [axis: Axis, at: number, from: number, to: number, low: string, high: string, start: string, end: string, clear: readonly [low: number, high: number], doors: readonly (readonly [number, number])[]];

/**
 * An opening in masonry: from, to, its sill and its head over the floor, how deep its jambs are, 1 where glass stands in it, and which of its jambs are not there
 * because the wall ends with it: 1 the low one, 2 the high one, 3 both.
 */
export type Hole = readonly [from: number, to: number, sill: number, head: number, deep: number, glazed: number, open?: number];

/** A lining on the face of masonry: `side` is 1 where its room lies toward more X (or Z). */
export type Lining = readonly [axis: Axis, at: number, side: 1 | -1, from: number, to: number, room: string, holes: readonly Hole[]];
