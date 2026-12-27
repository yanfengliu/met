/** Index doors and wall faces together. Gallery views, wall texts and the offline hang all need the same door order.
 * Scanning the full plan twice per gallery used to cost more than building the rooms. */
import { LININGS, PARTITIONS } from './room-plan.js';
import { shown } from './room-shell.js';
import { THICK, type Axis } from './room-types.js';

/** A stretch of wall or a doorway, with the side of the plane that faces the room. */
export interface WallSpan {
  readonly axis: Axis;
  readonly at: number;
  readonly side: 1 | -1;
  readonly from: number;
  readonly to: number;
}

interface Side extends WallSpan {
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
    const { axis, at, side } = wall;
    room.sides.push(wall);
    for (const [from, to] of doors) room.doors.push({ axis, at, side, from, to });
  }
  for (const [axis, at, from, to, low, high, , , , doors] of PARTITIONS) {
    add(low, { axis, at: at - THICK / 2, side: -1, from, to, holes: doors }, doors);
    add(high, { axis, at: at + THICK / 2, side: 1, from, to, holes: doors }, doors);
  }
  for (const [axis, at, side, from, to, name, holes] of LININGS) {
    const gaps = holes.filter(shown);
    const doors = gaps.filter(([a, b, sill]) => sill < 0.05 && b - a > 0.6);
    add(name, { axis, at, side, from, to, holes: gaps.map(([a, b]) => [a, b]) }, doors.map(([a, b]) => [a, b]));
  }
  return rooms;
}

let rooms: Map<string, Surround> | undefined;
const surround = (name: string): Surround | undefined => (rooms ??= index()).get(name);

export const doorsOf = (name: string): readonly WallSpan[] => surround(name)?.doors ?? [];
export const sidesOf = (name: string): readonly Side[] => surround(name)?.sides ?? [];
