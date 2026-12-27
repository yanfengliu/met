/**
 * The public routes the walk mode keeps open (plan docs/work/1_first-person-walk, milestones M2 and M2b), as plan polylines [x, z] along the walking line, each
 * with the floor level it starts and ends on. Walked by the unit walks (routes.test.ts); tests/e2e/routes.spec.ts stands the walker at places on them. Every segment runs
 * along an axis or at 45° to one, so a walker facing along an axis walks it with W, A, S or D, or two of them together.
 * R1: from the plaza on the entrance axis up the front steps, through the central doors and into the nave, round Roche's information desk (radius 3.08 m on
 * the axis at Z −17.6, so the route passes it 4.3 m north of the axis) back to the axis on the nave's west side. R2: from there up the Grand Staircase
 * over its landing to the second floor and a few metres into the cross hall at its head; walked back, it returns to the hall floor.
 * R3 and R4 start at the walk mode's Great Hall spawn (src/walk/spawns.ts), 8 m in from the hall's north end on the nave's middle line, and run on the main
 * floor through the floor map's doors (docs/research/interior.md, Plan source; the map in research/cache/). R3: north through gallery 100 and 101 into the
 * Old Kingdom gallery (103), on through 104 and 132 to 128, the lobby and 130, then into the Temple of Dendur hall at its south-east corner and along its
 * east walkway and the north walkway by the glass, to beside the platform. R4: south past the desk, through gallery 150 and the Greek galleries (153,
 * 160) into the Leon Levy and Shelby White Court, east of its basin. R5 (work unit 2, M1): from where R2 starts, up the Grand Staircase, across the
 * cross hall and through its doorway on the axis into gallery 600 (interior.md, The Grand Staircase), to the gallery's middle. R6 (work unit 2, M4): from
 * the Great Hall spawn through the Egyptian and Arms and Armor galleries and the passage from gallery 374 into the Charles Engelhard Court (interior.md,
 * The Charles Engelhard Court). R7 (work unit 2, integration): from the Great Hall spawn as R4 goes into gallery 153, then through its south wall's door,
 * Exhibition Gallery 199 and the corridor from it through the party wall into gallery 549, and through the court wall's door on Weston's door's axis into
 * the Petrie Court, to Weston's 1888 door (interior.md, Other skylit volumes). R8 and R9 (work unit 15) walk through the 1880 fronts' openings the owner chose to open on
 * 2026-11-04: R8 between the Lehman Wing's main floor and gallery 521 through the west front's doorways beside the entrance, R9 between the Hunt Wing's
 * galleries 300 and 301 and gallery 304 through the corridors in the east front's inner arches.
 */
import { EAST_Z, VAUX_BAY, VAUX_WEST_Z } from '../core/constants.js';
import { INNER_EAST_Z, VAUX_INNER_WEST_Z } from '../core/layout.js';
import { eastCorridor } from '../core/vaux-east.js';
import { WESTON_DOOR } from '../core/weston-facade.js';
import { FLOOR as LONG_ROOMS_Y } from '../medieval/tones.js';
import { PARTY_WALL, SOUTH_LINK } from '../mmw/dims.js';
import { ENGELHARD_PASSAGE, PETRIE_PASSAGE } from '../mmw/party-walls.js';
import { COURT_DOORS, type CourtDoor } from '../roche-south/kravis.js';
import { PAVING_GAP, walkWestY } from '../site/ground.js';
import { HALL_X, MAIN, NAVE_MID_Z, SECOND } from './dims.js';

export interface Route {
  readonly id: string;
  readonly points: readonly (readonly [number, number])[];
  /** Floor level at the first point and at the last. */
  readonly startY: number;
  readonly endY: number;
}

/** On the plaza on the axis, 5 m in front of the steps' foot; and on the axis in the nave, west of the desk, where R1 ends and R2 starts. */
const PLAZA: readonly [number, number] = [0, 25];
const NAVE_WEST: readonly [number, number] = [0, -24.7];
/** How far north of the axis R1 passes the desk, and where it turns off the axis and back: past the east colonnade (Z −9.37), clear of the desk. */
const DESK_PASS_X = 4.3;
const OFF_AXIS_Z = -10.5;
/** Where the walk mode's Great Hall spawn stands. */
const HALL_SPAWN: readonly [number, number] = [HALL_X - 8, NAVE_MID_Z];

export const ROUTE_R1: Route = {
  id: 'R1',
  points: [PLAZA, [0, OFF_AXIS_Z], [DESK_PASS_X, OFF_AXIS_Z - DESK_PASS_X], [DESK_PASS_X, NAVE_WEST[1] + DESK_PASS_X], NAVE_WEST],
  // The plaza's granite lies a paving gap over the sidewalk's level (src/model/site/plaza.ts).
  startY: walkWestY(...PLAZA) + PAVING_GAP,
  endY: MAIN,
};

export const ROUTE_R2: Route = {
  id: 'R2',
  points: [NAVE_WEST, [0, -63.5]],
  startY: MAIN,
  endY: SECOND,
};

/** Gallery 600's middle on the axis: between the core's east wall (its inner face, core/layout.ts) and its wall with gallery 601 (Z −75.05; core/plan-data.ts). */
export const GALLERY_600_MID_Z = (INNER_EAST_Z + -75.05) / 2;

export const ROUTE_R5: Route = {
  id: 'R5',
  points: [NAVE_WEST, [0, GALLERY_600_MID_Z]],
  startY: MAIN,
  endY: SECOND,
};

/**
 * R3's turns, each on the middle of a map door it passes: the door of the wing's partition on Z −10.95 (X 38.5), the door from 101 into 103 on X 45.4
 * (Z −6.335), the door from 132 into 128 on Z −24.4 (X 102.83), the door from 128 into the lobby on Z −32.05 (X 104.18), the door from 130 into the hall on
 * X 114.36 (Z −38.4, the east walkway's middle), and the north walkway's middle between the pool and the glass (X 150.3); it ends beside the platform's side steps.
 */
export const ROUTE_R3: Route = {
  id: 'R3',
  points: [HALL_SPAWN, [38.5, NAVE_MID_Z], [38.5, -6.335], [98, -6.335], [102.83, -11.165], [102.83, -28], [104.18, -29.35], [104.18, -38.4], [150.3, -38.4], [150.3, -68]],
  startY: MAIN,
  // The Dendur walkways are on the main floor (src/model/roche-north/plan.ts, DENDUR_FLOOR_Y).
  endY: MAIN,
};

/** R4's way round the seated king and the desk, 4 m west of their middle line (0.57 m clear of the desk at a walker's radius), then turn just west of the central marbles in gallery 153. */
const DESK_PASS_Z = NAVE_MID_Z - 4;

const MARBLE_PASS_Z = NAVE_MID_Z - 1.85;
const SOUTH_AISLE = [HALL_SPAWN, [19, NAVE_MID_Z], [15, DESK_PASS_Z], [-4, DESK_PASS_Z], [-8, NAVE_MID_Z],
  [-61.9, NAVE_MID_Z], [-63.75, MARBLE_PASS_Z]] as const;
export const ROUTE_R4: Route = {
  id: 'R4',
  // Take the open west aisle past the Temple of Artemis column, then
  // rejoin the axis at the first threshold of the Roman court. Inside, turn
  // east of the axis, where the bronze boy stands before the fountain.
  points: [...SOUTH_AISLE, [-81.53, MARBLE_PASS_Z], [-83.38, NAVE_MID_Z], [-90.03, NAVE_MID_Z],
    [-92.19, -20.245], [-96.38, -20.245], [-98.51, NAVE_MID_Z], [-107.5, NAVE_MID_Z], [-110.2, -15.4]],
  startY: MAIN,
  // The court's green marble field lies 4 cm over the main floor (src/model/mmw/greek-court.ts).
  endY: MAIN + 0.04,
};

/** Where R6 goes through the wall into the Engelhard Court: the middle of the passage (src/model/mmw/party-walls.ts). */
const ENGELHARD_PASSAGE_X = (ENGELHARD_PASSAGE.a + ENGELHARD_PASSAGE.b) / 2;
/** Midway between the mapped end of the partition between 373 and 374 and the plaster on the Morgan wing's wall. */
const ARMOR_PASSAGE_Z = (-93.45 - 95.19) / 2;

/**
 * R6 (work unit 2, M4), into the Engelhard Court. Its turns, each in the middle of a map door it passes or of the line the walker has clear: R3's way
 * north to X 38.5 and east to Z −6.335 in gallery 101; north along it over the north seam to the door from gallery 103 into 102 (X 50.18, on Z −10.94);
 * west down 102 past the end of its north wall (Z −24.75); north to X 54.41, then west along it by the south side of the Grace Rainey Rogers Auditorium,
 * through galleries 377 and 370 at the Arms and Armor Court's south end and through 370's door into 373 (on Z −86.0); north behind the partition to the
 * passage into the court; west through it into the court's east walk, south along it to X 72.0, and west between two of its columns (X 70.81 and 76.62)
 * into the court, clear of the bank steps on the north and French's memorial by the south loggia.
 */
export const ROUTE_R6: Route = {
  id: 'R6',
  points: [HALL_SPAWN, [38.5, NAVE_MID_Z], [38.5, -6.335], [50.18, -6.335], [50.18, -24.75], [54.41, -24.75], [54.41, ARMOR_PASSAGE_Z], [ENGELHARD_PASSAGE_X, ARMOR_PASSAGE_Z], [ENGELHARD_PASSAGE_X, -100], [72, -100], [72, -110]],
  startY: MAIN,
  endY: MAIN,
};

/** Where R7 leaves R4 to go south: the middle of the door X −68.2..−66.45 in gallery 153's south wall on Z −22.1 (src/model/mmw/plan-data.ts MAP_WALLS). */
const GALLERY_153_DOOR_X = -67.325;
/** Where R7 turns in Exhibition Gallery 199 toward the corridor: 2.2 m short of the south link's party wall at its park end (src/model/mmw/party-walls.ts). */
const GALLERY_199_TURN_Z = SOUTH_LINK.z0 + PARTY_WALL + 2.2;
/** The middle of the corridor through the party wall into gallery 549 (src/model/mmw/party-walls.ts PETRIE_PASSAGE). */
const PETRIE_PASSAGE_X = (PETRIE_PASSAGE.a + PETRIE_PASSAGE.b) / 2;
/** The court wall's door that spans Weston's door's axis (src/model/roche-south/kravis.ts COURT_DOORS: the map's fourth, Z −102.11..−99.74). */
function courtDoorOnAxis(): CourtDoor {
  const door = COURT_DOORS.find((d) => d.z0 < WESTON_DOOR.z && WESTON_DOOR.z < d.z1);
  if (door === undefined) throw new Error("no court door spans Weston's door's axis");
  return door;
}
/**
 * The door from gallery 549 into the Petrie Court that R7 takes (work unit 24): the one on Weston's door's axis, which R7 walks straight along from the
 * gallery to the door, 1.14 m from the court door's west jamb and 1.23 m from its east one.
 */
export const COURT_DOOR: CourtDoor = courtDoorOnAxis();
/** Where R7 ends: on Weston's door's axis 3.5 m out from its frame in the court, 3 m before the porch's pedestals (src/model/core/weston-door.test.ts). */
export const WESTON_APPROACH: readonly [number, number] = [WESTON_DOOR.x - 3.5, WESTON_DOOR.z];

/**
 * R7 (work unit 2, integration), into the Petrie Court: R4's way south past the desk and down gallery 153 to its south wall's door; south through it and
 * Exhibition Gallery 199 to 2.2 m short of the party wall the south link shares with the Kravis Wing; along it to the corridor and west through it, down
 * gallery 549 to Weston's door's axis; and north along the axis through the court wall's door on it (COURT_DOOR) and across the court, through the gap its
 * artworks' row leaves from Z −112.5 to −94.5 (src/model/collection/spaces-b.ts), to before the door. The door itself is walked through by the e2e walk (tests/e2e/routes.spec.ts) and src/model/core/weston-door.test.ts.
 */
export const ROUTE_R7: Route = {
  id: 'R7',
  points: [...SOUTH_AISLE, [GALLERY_153_DOOR_X, MARBLE_PASS_Z], [GALLERY_153_DOOR_X, GALLERY_199_TURN_Z], [PETRIE_PASSAGE_X, GALLERY_199_TURN_Z], [PETRIE_PASSAGE_X, WESTON_APPROACH[1]], WESTON_APPROACH],
  startY: MAIN,
  endY: MAIN,
};

/** R8's ends on the Lehman Wing's main floor, 4.65 m out from the 1880 front, either side of its court's east tip; its crossing of gallery 521, between the works at its windows and those on its axis. */
const LEHMAN_FRONT_Z = VAUX_WEST_Z - 4.65;
const GALLERY_521_MID_Z = VAUX_INNER_WEST_Z + 3.25;

/**
 * R8 (work unit 15, the owner's call of 2026-11-04): from the Lehman Wing's main floor south of its court's east tip, east through the 1880 west front's
 * doorway at X −5.8 into gallery 521, north across it and west out through the doorway at +5.8 onto the wing's main floor north of the tip
 * (src/model/core/vaux-front.ts WEST_DOORWAY_X). The wing's two sides also meet along the front, before the court's tip; the route crosses in gallery 521.
 */
export const ROUTE_R8: Route = {
  id: 'R8',
  points: [[-VAUX_BAY, LEHMAN_FRONT_Z], [-VAUX_BAY, GALLERY_521_MID_Z], [VAUX_BAY, GALLERY_521_MID_Z], [VAUX_BAY, LEHMAN_FRONT_Z]],
  startY: MAIN,
  endY: MAIN,
};

/** The Hunt Wing's main-floor slab, bare in its galleries; the Great Hall's marble stands 3 cm on it (src/model/hunt/podium.ts, hall.ts). */
export const HUNT_SLAB_TOP_Y = MAIN - 0.03;
/** R9's ends in galleries 300 and 301, 9 m east of the core's east front; its crossing in gallery 304, 2.5 m from the front's inner face, clear of the iron posts on Z −75.06 (src/model/core/vaux-shell.ts). */
const BYZANTINE_Z = EAST_Z + 9;
const GALLERY_304_Z = INNER_EAST_Z - 2.5;
const corridorMid = (s: number): number => {
  const [a, b] = eastCorridor(s);
  return (a + b) / 2;
};

/**
 * R9 (work unit 15, the owner's call of 2026-11-04): from the Hunt Wing's gallery 300, south of the Grand Staircase, west through the corridor in the
 * 1880 east front's inner arch on that side into gallery 304, north across it and east out through the corridor on the north side into gallery 301
 * (src/model/core/vaux-east.ts eastCorridor), all three on the medieval galleries' floors.
 */
export const ROUTE_R9: Route = {
  id: 'R9',
  points: [[corridorMid(-1), BYZANTINE_Z], [corridorMid(-1), GALLERY_304_Z], [corridorMid(1), GALLERY_304_Z], [corridorMid(1), BYZANTINE_Z]],
  startY: LONG_ROOMS_Y,
  endY: LONG_ROOMS_Y,
};

/** The same route walked the other way. */
export function reversed(route: Route): Route {
  return { id: `${route.id} back`, points: [...route.points].reverse(), startY: route.endY, endY: route.startY };
}
