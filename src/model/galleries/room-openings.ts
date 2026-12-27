/** Index doors and wall faces together. Gallery views, wall texts and the offline hang all need the same door order.
 * Scanning the full plan twice per gallery used to cost more than building the rooms. */
import { COURT_DOORS, COURT_WALL, COURT_X0 } from '../roche-south/kravis.js';
import { LININGS, PARTITIONS } from './room-plan.js';
import { liningDepth, shown } from './room-shell.js';
import { THICK, type Axis } from './room-types.js';

/** A stretch of wall or a doorway, with the side of the plane that faces the room. */
export interface WallSpan {
  readonly axis: Axis;
  readonly at: number;
  /** Face of the finish, forward of the door coordinates where masonry has a lining. */
  readonly finish: number;
  readonly side: 1 | -1;
  readonly from: number;
  readonly to: number;
}

interface Side extends WallSpan {
  /** Other face of a partition, or the masonry immediately behind a lining. */
  readonly back: number;
  readonly holes: readonly (readonly [number, number])[];
}

interface Surround {
  readonly sides: Side[];
  readonly doors: WallSpan[];
}

function index(): Map<string, Surround> {
  const rooms = new Map<string, Surround>();
  function add(name: string, wall: Side, doors: Side['holes']): void {
    if (!name) return;
    let room = rooms.get(name);
    if (!room) {
      room = { sides: [], doors: [] };
      rooms.set(name, room);
    }
    const { axis, at, side, finish } = wall;
    room.sides.push(wall);
    for (const [from, to] of doors) room.doors.push({ axis, at, side, finish, from, to });
  }
  for (const [axis, at, from, to, low, high, , , , doors] of PARTITIONS) {
    const a = at - THICK / 2, b = at + THICK / 2;
    add(low, { axis, at: a, finish: a, back: b, side: -1, from, to, holes: doors }, doors);
    add(high, { axis, at: b, finish: b, back: a, side: 1, from, to, holes: doors }, doors);
  }
  // Petrie Court's stonework has no lining. Keep the eight actual ways in clear when placing the works in 549.
  const court = rooms.get('549');
  for (const { z0, z1 } of COURT_DOORS) court?.doors.push({ axis: 'x', at: COURT_X0 - COURT_WALL, finish: COURT_X0 - COURT_WALL, side: -1, from: z0, to: z1 });
  for (const [axis, at, side, from, to, name, holes] of LININGS) {
    const gaps = holes.filter(shown);
    const doors = gaps.filter(([a, b, sill]) => sill < 0.05 && b - a > 0.6);
    add(name, { axis, at, side, finish: at + side * liningDepth(name), back: at, from, to, holes: gaps.map(([a, b]) => [a, b]) }, doors.map(([a, b]) => [a, b]));
  }
  return rooms;
}

let rooms: Map<string, Surround> | undefined;
const surround = (name: string): Surround | undefined => (rooms ??= index()).get(name);

export const doorsOf = (name: string): readonly WallSpan[] => surround(name)?.doors ?? [];
export const sidesOf = (name: string): readonly Side[] => surround(name)?.sides ?? [];
