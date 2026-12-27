/**
 * The way in and out as one floor: from the curb up between the front steps' handrails, over the landing, up the three risers in the arch, through the doors on either side of the middle one and into the hall.
 * Those who come and go live on it, so that they need no change of floor on the way; the floors of the plaza and of the hall meet nowhere else. The middle door and the lane before it stay the visitor's.
 */
import { CURB_WEST_Z, LANDING_Y, MAIN_FLOOR_Y, STEPS_BOTTOM_Z, STEPS_TOP_Z } from '../model/frame.js';
import { NAVE_MID_Z, SCREEN_Z, WALL_BACK_Z } from '../model/hunt/dims.js';
import { STEPS_BACK_Z } from '../model/site/steps.js';
import { Floor } from './sim/floor.js';
import type { Cover, Flight, Past } from './sim/floor.js';
import type { Gate, Spot } from './sim/plan.js';
import { Routes } from './sim/routes.js';
import { isRound } from './sim/shapes.js';
import type { Solid } from './sim/shapes.js';

/** Its number among the plan's floors. */
export const WAY = 2;

/** How far to either side and into the hall it goes. */
const WIDE = 34, DEEP = NAVE_MID_Z - 9;
/** The middle of the way between the rails of the front steps and the visitor's lane, and through a door. */
const STAIR_X = 2.75, DOOR_X = 2.42;
/** Risers in the arch (src/model/hunt/podium.ts). */
const RISERS = 3;

/** The doors that people pass (src/model/hunt/arches.ts): where their leaves hang. */
export const GATES: readonly Gate[] = [{ id: 'hunt-entrance-south', x: -2.4, z: -1.655 }, { id: 'hunt-entrance-north', x: 2.4, z: -1.655 }];

const both = (x0: number, x1: number, z0: number, z1: number): Solid[] => [{ x0, x1, z0, z1 }, { x0: -x1, x1: -x0, z0, z1 }];

/** The facade from the jambs outward, the screen's middle with its columns and the door between them, and the brass rails on the arch's steps. */
const FRONT_WALL: readonly Solid[] = [...both(3.2, WIDE + 2, WALL_BACK_Z - 0.1, STEPS_BACK_Z + 0.1), { x0: -1.5, x1: 1.5, z0: -1.95, z1: -0.7 }, ...both(1.25, 1.37, -0.75, 0.26)];

/** One flight from the hall's floor down to the pavement; the landing is its widest tread. */
function flight(front: Flight): Flight {
  const deep = -SCREEN_Z / RISERS, rise = (MAIN_FLOOR_Y - LANDING_Y) / RISERS, foot = -STEPS_TOP_Z;
  return {
    down: (x, z) => (z < STEPS_BACK_Z ? z - STEPS_TOP_Z : front.down(x, z)),
    way: (x, z) => (z < STEPS_BACK_Z ? [0, 1] : front.way(x, z)),
    treads: [{ from: foot - 2 * deep, to: foot - deep, y: LANDING_Y + 2 * rise }, { from: foot - deep, to: foot, y: LANDING_Y + rise }, { from: foot, to: 0, y: LANDING_Y }, ...front.treads],
  };
}

/** Up between the rails and the lane on the side one comes from, and down on the side one goes to. */
const past: Past = (ax, az, bx, bz) => {
  const goesIn = bz < SCREEN_Z, side = (goesIn ? ax : bx) < 0 ? -1 : 1;
  if (goesIn === az < SCREEN_Z) return [];
  const way = [{ x: side * STAIR_X, z: STEPS_BOTTOM_Z + 0.7 }, { x: side * STAIR_X, z: STEPS_TOP_Z - 0.4 }, { x: side * DOOR_X, z: -1 }];
  return goesIn ? way.filter((p) => p.z < az - 0.3) : way.reverse().filter((p) => p.z > az + 0.3);
};

export function wayFloor(front: Flight, pavement: (x: number, z: number) => number, plaza: readonly Solid[], hall: readonly Solid[], mats: readonly Cover[]): Floor {
  // What lies far from it would only slow the search for a way.
  const near = (s: Solid): boolean => (isRound(s) ? Math.abs(s.x) < WIDE && s.z > DEEP - 1 : s.x1 > -WIDE && s.x0 < WIDE && s.z1 > DEEP - 1);
  const last = front.treads[front.treads.length - 1]?.to ?? 0;
  return new Floor(
    new Routes([...plaza.filter(near), ...hall.filter(near), ...FRONT_WALL], (x, z) => (z > STEPS_BACK_Z + 0.35 ? Math.abs(x) < WIDE - 1 && z < CURB_WEST_Z - 0.5 : z > WALL_BACK_Z - 0.15 ? Math.abs(x) < 3.2 : Math.abs(x) < WIDE - 6 && z > DEEP)),
    (x, z) => (z < STEPS_BACK_Z ? MAIN_FLOOR_Y : front.down(x, z) < last ? LANDING_Y : pavement(x, z)), flight(front), past, mats,
  );
}

const spot = (x: number, z: number, high: boolean, see: Spot['see'], room = 3): Spot => ({ floor: WAY, use: high ? 'view' : 'far', x, z, see, room, high });

/** Where they turn round: at the curb, and here and there in the hall. */
export function waySpots(front: Spot['see'], hall: Spot['see']): Spot[] {
  return [
    ...([[-31.2, 26.8], [31.4, 22.9], [-17.4, 26.9], [17.4, 27.2], [-9.4, 26.6], [10.7, 24.7], [24.4, 27.4], [-23.6, 22.4]] as const).map(([x, z]) => spot(x, z, false, front)),
    ...([[10.3, -18.6], [-14.7, -19.1], [16.7, -16.4], [19.3, -17.9], [-3.6, -13.6], [-17.8, -17.4], [13.9, -15.8], [-10.9, -14.2]] as const).map(([x, z]) => spot(x, z, true, hall)),
  ];
}
