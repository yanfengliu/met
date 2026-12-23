/**
 * The Egyptian galleries as rooms (floor map 100 to 138, but for the Temple of Dendur's hall): what the steps of the wings they lie in lay and raise.
 */
import type { Kit } from '../../build/types.js';
import { SLAB } from '../mmw/dims.js';
import { FLOOR } from './dims.js';
import { entrance, entranceFloors } from './entrance.js';
import { lay } from './granite-floor.js';
import { GRANITE } from './plan.js';
import { firstBay, rooms } from './rooms.js';

/** In Hunt's north wing: gallery 100, the bays beside it, and the first bay of the long gallery. */
export function egyptEntrance(kit: Kit): void {
  entranceFloors(kit);
  entrance(kit);
  firstBay(kit);
}

/** In the McKim, Mead & White wings: the granite in place of the main floor's slabs, and the rooms' walls, ceilings, cases and lamps. */
export function egyptFloors(kit: Kit): void {
  for (const [x0, z0, x1, z1] of GRANITE) lay(kit, x0, z0, x1, z1, FLOOR - SLAB, FLOOR);
}

export const egyptRooms = rooms;
