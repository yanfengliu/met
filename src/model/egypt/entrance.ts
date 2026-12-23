/**
 * Gallery 100, the way into Ancient Egypt from the Great Hall: a low flat soffit over the entrance, the mastaba's screen wall before it, and behind that the
 * court of the Tomb of Perneb under a cove of light (docs/research/interior-images.md #131, #132), with galleries 101 and 138 as open bays at its sides and,
 * through the tomb's door, a small stone room lit from above. What stands in it is the collection's (src/model/galleries/steps.ts).
 */
import { Matrix4, Quaternion, Vector3 } from 'three';

import type { Kit } from '../../build/types.js';
import { at } from '../hunt/shapes.js';
import { UNIT_BOX } from '../mmw/shapes.js';
import { DOORWAY, FLOOR, FRONT, HUNT_CEILING, HUNT_SLAB, ROOM, SCREEN, SOFFIT, WAY } from './dims.js';
import { chapelFloor, chapelRoom } from './chapel-room.js';
import { COVE, FABRIC, fabric, put } from './fabric.js';
import { lay } from './granite-floor.js';
import { BAY_SPOTS, DOWNLIGHTS, fittings } from './lamps.js';
import { limestoneBlocks } from './stone.js';
import { screenWall } from './screen-wall.js';
import { FOOT, wall } from './walls.js';

const TOP = HUNT_CEILING;
/** The side bays' ceiling, 5.9 m over the floor, and the beams under it. */
const BAY = { y: 10.02, beam: 0.24, z0: -33.2, z1: -3.2 } as const;
/** The openings from the Great Hall in its end wall (hunt/walls.ts `hallWalls`): the middles, half widths and heads of the three before the soffit and one in each bay. */
const HALL_MIDDLE = (-33.2 - 3.1) / 2;
const HALL_DOORS = [[-4.3, 1, 4.6], [0, 1.3, 5.2], [4.3, 1, 4.6], [-11.95, 0.9, 4], [11.95, 0.9, 4]].map(([d = 0, half = 0, head = 0]) => [HALL_MIDDLE + d - half, HALL_MIDDLE + d + half, FLOOR + head] as const);
const SKIN = 0.03;
/** Hunt's old north wall, where his slab ends (hunt/walls.ts `seamWall`). */
const SEAM = 48.2;

/** Paint and skirting on the Great Hall's end wall, round its openings. */
function hallSide(kit: Kit, z0: number, z1: number, top: number): void {
  const x = ROOM.x0;
  const doors = HALL_DOORS.filter(([a, b]) => b > z0 && a < z1).sort((p, q) => p[0] - q[0]);
  let from = z0;
  for (const [a, b, head] of [...doors, [z1, z1, top] as const]) {
    if (a - from > 0.05) {
      put(kit, FABRIC.wall, x, FLOOR, from, x + SKIN, top, a);
      put(kit, FABRIC.skirting, x, FLOOR, from, x + SKIN + FOOT.out, FLOOR + FOOT.h, a);
    }
    if (b > a && top > head) put(kit, FABRIC.wall, x, head, a, x + SKIN, top, b);
    from = b;
  }
}

/** One of the open bays: a ceiling higher than the soffit, on beams across it, and a plain cornice. */
function bay(kit: Kit, z0: number, z1: number): void {
  const x1 = ROOM.x1 - 0.2;
  put(kit, FABRIC.ceiling, ROOM.x0, BAY.y, z0, x1, BAY.y + 0.04, z1);
  for (let k = 1; k < 4; k += 1) {
    const x = ROOM.x0 + ((x1 - ROOM.x0) * k) / 4;
    put(kit, FABRIC.ceiling, x - 0.2, BAY.y - BAY.beam, z0, x + 0.2, BAY.y, z1);
  }
  for (const [a, b] of [[z0, z0 + 0.3], [z1 - 0.3, z1]] as const) put(kit, FABRIC.ceiling, ROOM.x0, BAY.y - BAY.beam, a, x1, BAY.y, b);
  hallSide(kit, z0, z1, BAY.y);
}

/**
 * Gallery 101's side to the avenue and gallery 138's to the staircase: painted, a skirting along it, and in 101 drawn blinds of thin cloth, bright with
 * the day behind them, over the front's two windows (hunt/walls.ts `EXT_WINDOW`).
 */
function outerSides(kit: Kit): void {
  const { x0 } = ROOM;
  const x1 = ROOM.x1 - 0.2;
  const z = BAY.z1 - SKIN;
  const [sill, head] = [5.4, 9.12];
  const windows = [[33.4, 34.9], [44.85, x1]] as const;
  put(kit, FABRIC.wall, x0, FLOOR, z, x1, sill - 0.06, BAY.z1);
  put(kit, FABRIC.wall, x0, head + 0.06, z, x1, BAY.y, BAY.z1);
  put(kit, FABRIC.wall, x0, sill - 0.06, z, windows[0][0] - 0.06, head + 0.06, BAY.z1);
  put(kit, FABRIC.wall, windows[0][1] + 0.06, sill - 0.06, z, windows[1][0] - 0.06, head + 0.06, BAY.z1);
  for (const [a, b] of windows) {
    put(kit, FABRIC.blind, a - 0.05, sill - 0.05, z + 0.012, b + (b === x1 ? 0 : 0.05), head + 0.05, BAY.z1);
    put(kit, FABRIC.casing, a - 0.09, sill - 0.12, z - 0.04, b + (b === x1 ? 0 : 0.09), sill - 0.04, z);
  }
  put(kit, FABRIC.skirting, x0, FLOOR, z - FOOT.out, x1, FLOOR + FOOT.h, z);
  put(kit, FABRIC.wall, x0, FLOOR, BAY.z0, x1, BAY.y, BAY.z0 + SKIN);
  put(kit, FABRIC.skirting, x0, FLOOR, BAY.z0 + SKIN, x1, FLOOR + FOOT.h, BAY.z0 + SKIN + FOOT.out);
  // Behind the paint on that side stands the wall itself. Its 0.8 m are an estimate, enough to keep out the light traced in the rooms by the staircase.
  put(kit, FABRIC.plaster, x0 - 0.7, HUNT_SLAB, BAY.z0 - 0.8, ROOM.x1 + 0.2, TOP, BAY.z0);
}

/** The soffit and its edges, and the painted wall over the mastaba's two outer faces. */
function soffit(kit: Kit): void {
  const { y, x1, z0, z1 } = SOFFIT;
  put(kit, FABRIC.ceiling, ROOM.x0, y, z0, x1, y + 0.05, z1);
  put(kit, FABRIC.ceiling, ROOM.x0, y, z0 - 0.05, x1, TOP, z0);
  put(kit, FABRIC.ceiling, ROOM.x0, y, z1, x1, TOP, z1 + 0.05);
  put(kit, FABRIC.ceiling, x1 - 0.05, y + 0.05, z0, x1, TOP, z1);
}

/** The quarter-round cove over the court, in flat boards on three sides (./fabric.ts shades it round), and the ceiling between. */
function cove(kit: Kit): void {
  const { foot, radius, x, z0, z1 } = COVE;
  const boards = 9;
  const thick = 0.03;
  const board = (middle: Vector3, along: 'x' | 'z', out: Vector3, long: number, wide: number): void => {
    const run = along === 'z' ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
    const across = new Vector3().crossVectors(out, run);
    const turn = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, out, run));
    kit.add(UNIT_BOX, fabric, new Matrix4().compose(middle.clone().addScaledVector(out, thick / 2), turn, new Vector3(wide, thick, long)), FABRIC.cove);
  };
  const west = SOFFIT.x1;
  for (let i = 0; i < boards; i += 1) {
    const a = (Math.PI / 2) * ((i + 0.5) / boards);
    const wide = 2 * radius * Math.tan(Math.PI / 4 / boards) + 0.002;
    const [c, s] = [Math.cos(a) * radius, Math.sin(a) * radius];
    board(new Vector3(x - radius + c, foot + s, (z0 + z1) / 2), 'z', new Vector3(Math.cos(a), Math.sin(a), 0), z1 - z0, wide);
    board(new Vector3((west + x) / 2, foot + s, z0 + radius - c), 'x', new Vector3(0, Math.sin(a), -Math.cos(a)), x - west, wide);
    board(new Vector3((west + x) / 2, foot + s, z1 - radius + c), 'x', new Vector3(0, Math.sin(a), Math.cos(a)), x - west, wide);
  }
  put(kit, FABRIC.cove, west, foot + radius, z0 + radius - 0.02, x - radius + 0.02, foot + radius + 0.03, z1 - radius + 0.02);
}

/** The small room behind the tomb's door, whose far wall one sees from the court. */
function behindTheDoor(kit: Kit): void {
  const back = FRONT.x + FRONT.deep;
  const room = { x1: 46.35, z0: -19.2, z1: -16.4, top: 7.4 } as const;
  put(kit, FABRIC.relief, room.x1, FLOOR, room.z0, room.x1 + 0.1, room.top, room.z1);
  put(kit, FABRIC.dark, room.x1 - 0.02, FLOOR, room.z0, room.x1, FLOOR + 0.24, room.z1);
  put(kit, FABRIC.buff, back, FLOOR, room.z0 - 0.1, room.x1 + 0.1, room.top, room.z0);
  put(kit, FABRIC.buff, back, FLOOR, room.z1, room.x1 + 0.1, room.top, room.z1 + 0.1);
  put(kit, FABRIC.ceiling, back, room.top, room.z0 - 0.1, room.x1 + 0.1, room.top + 0.05, room.z1 + 0.1);
  // Beside and over the passage's end.
  const [a, b] = [FRONT.axis - DOORWAY.half, FRONT.axis + DOORWAY.half];
  put(kit, FABRIC.buff, back, FLOOR, room.z0, back + 0.04, room.top, a);
  put(kit, FABRIC.buff, back, FLOOR, b, back + 0.04, room.top, room.z1);
  put(kit, FABRIC.buff, back, FLOOR + DOORWAY.head, a, back + 0.04, room.top, b);
}

/** Slate pedestals, each a block on a broader step: the lion's and the stela's as the photograph of 2003 has them, the two figures' after the stela's. */
const PEDESTALS = {
  lion: { x: 36.7, z: -14.6, block: [0.76, 0.41, 2.03], step: [0.98, 0.21, 2.2] },
  stela: { x: 37.38, z: -22.16, block: [0.4, 0.72, 0.44], step: [0.58, 0.2, 0.7] },
  striding: { x: 34.6, z: -12.6, block: [0.42, 0.82, 0.42], step: [0.6, 0.2, 0.6] },
  seated: { x: 34.2, z: -23.3, block: [0.4, 0.95, 0.4], step: [0.6, 0.2, 0.6] },
} as const;
/** Which works stand on them, and the height of their tops. */
export const ON_PEDESTALS: ReadonlyMap<number, number> = new Map(([[549541, 'lion'], [545799, 'stela'], [543903, 'striding'], [552339, 'seated']] as const).map(([id, name]) => [id, FLOOR + PEDESTALS[name].step[1] + PEDESTALS[name].block[1]]));

function pedestals(kit: Kit): void {
  for (const { x, z, block, step } of Object.values(PEDESTALS)) {
    const foot = FLOOR + step[1];
    put(kit, FABRIC.slate, x - step[0] / 2, FLOOR, z - step[2] / 2, x + step[0] / 2, foot, z + step[2] / 2);
    put(kit, FABRIC.slate, x - block[0] / 2, foot, z - block[2] / 2, x + block[0] / 2, foot + block[1], z + block[2] / 2);
  }
}

/** The painted walls behind and round the mastaba: over its sides, behind its stepped face, and the lobby the way in from gallery 101 turns through. */
function mastabaWalls(kit: Kit): void {
  const [x0, x1] = [SCREEN.back - 0.1, ROOM.x1];
  put(kit, FABRIC.wall, SCREEN.face + 0.2, FLOOR + 4.6, SCREEN.south + 0.06, x1, TOP, SCREEN.south + 0.14);
  const z = SCREEN.foot - 1.24;
  const door = { from: 40.53, to: 42.35, head: 2.49 } as const;
  put(kit, FABRIC.wall, x0, FLOOR, z, door.from, TOP, z + 0.08);
  put(kit, FABRIC.wall, door.to, FLOOR, z, x1, TOP, z + 0.08);
  put(kit, FABRIC.wall, door.from, FLOOR + door.head, z, door.to, TOP, z + 0.08);
  put(kit, FABRIC.wall, SCREEN.back - 0.05, FLOOR, -13.39, 41.83, TOP, -13.27);
  // Over the gaps beside the tomb's leaning corners, more stone behind the cove's foot.
  for (const z of [FRONT.z0, FRONT.z1]) put(kit, FABRIC.block, FRONT.x + 0.64, FLOOR + FRONT.height + 0.004, z - 0.3, FRONT.x + 0.68, COVE.foot + 0.3, z + 0.3);
  // The court's south door gives on a store: a dark wall just behind it.
  put(kit, FABRIC.dark, 40.6, FLOOR, -23.1, 42.2, FLOOR + 2.6, -23.02);
}

export function entranceFloors(kit: Kit): void {
  const court = SCREEN.face + 0.1;
  const x1 = SEAM;
  // The granite runs round the mastaba; pale paving lies in its court and through the door (`entrance`).
  lay(kit, ROOM.x0, BAY.z0, court, BAY.z1, HUNT_SLAB, FLOOR);
  lay(kit, court, BAY.z0, x1, SCREEN.south + 0.2, HUNT_SLAB, FLOOR);
  lay(kit, court, SCREEN.foot - 0.2, ROOM.x1, BAY.z1, HUNT_SLAB, FLOOR);
  lay(kit, ROOM.x1, -10.55, x1, BAY.z1, HUNT_SLAB, FLOOR);
  // Over the sill of Hunt's old end wall, a hair above it.
  lay(kit, x1, -10.89, 49.4, BAY.z1, FLOOR - 0.02, FLOOR + 0.002);
  chapelFloor(kit);
}

export function entrance(kit: Kit): void {
  kit.add(screenWall(), limestoneBlocks, at(0, 0, 0));
  put(kit, FABRIC.paving, SCREEN.face + 0.1, HUNT_SLAB, SCREEN.south + 0.2, ROOM.x1, FLOOR, SCREEN.foot - 0.2);
  put(kit, FABRIC.paving, ROOM.x1, HUNT_SLAB, SCREEN.south + 0.2, SEAM, FLOOR, -16.4);
  soffit(kit);
  cove(kit);
  mastabaWalls(kit);
  pedestals(kit);
  behindTheDoor(kit);
  hallSide(kit, SOFFIT.z0, SOFFIT.z1, SOFFIT.y);
  bay(kit, BAY.z0, SOFFIT.z0 - 0.05);
  bay(kit, SOFFIT.z1 + 0.05, BAY.z1);
  outerSides(kit);
  // The partition between these rooms and galleries 102 and 103, and its door to the long gallery.
  wall(kit, { along: 'z', line: ROOM.x1, from: -10.95, to: BAY.z1, foot: FLOOR, top: TOP, thick: 0.4, doors: [[WAY.from, WAY.to, WAY.head]] });
  chapelRoom(kit);
  wall(kit, { along: 'z', line: ROOM.x1, from: BAY.z0, to: SCREEN.south + 0.1, foot: FLOOR, top: TOP, thick: 0.4 });
  fittings(kit, DOWNLIGHTS, true);
  fittings(kit, BAY_SPOTS, false);
  for (const x of [35.05, 41.95]) for (const [a, b] of [[-10.6, -4], [-31.4, -25.6]] as const) put(kit, FABRIC.track, x - 0.018, 9.6, a, x + 0.018, 9.64, b);
}
