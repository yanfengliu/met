/**
 * The museum as the crowd knows it: the front steps and the sidewalk, and the Great Hall, taken from the model's own dimensions.
 * Solids are where src/model/hunt/dims.ts and the site put them, some rounded outward; plan.test.ts holds them against the page's own collision geometry.
 * Which places people like is a choice, after the photographs of the plaza (Schneider 2019, Halun 2023) and of the hall (2020, 2025, 2026): twos to fours on the hall's floor, most of them near the desk, some at its counter and at the ticket machines. Where they sit: ./seats.ts.
 */
import { END_WAYS, HALL_END_WALL_X, HALL_WEST_Z, HALL_X, NAVE_MID_Z, PIER_X, WALL_BACK_Z } from '../model/hunt/dims.js';
import { BAYS, CENTRE_COLUMNS, COLUMN_SET, CROSS, CROSSES, CURTAIN, EAST, EDGE_SET, END_COLUMN_X, END_COLUMNS, KING, kioskX, PIER, SIDES, TICKETS, WEST } from '../model/hunt/hall-dims.js';
import { CURB_WEST_Z, LANDING_Y, MAIN_FLOOR_Y, STEPS_BOTTOM_Z, STEPS_TOP_Z } from '../model/frame.js';
import { PAVING_GAP, walkWestY } from '../model/site/ground.js';
import { FACADE_BEDS, FOUNTAINS, GROVES } from '../model/site/plaza.js';
import { alleeTrees } from '../model/site/plaza-trees.js';
import { LANDING_HALF_WIDTH, STEPS_BACK_Z, stepRows } from '../model/site/steps.js';
import { WEST_SIDE, coresOf } from '../planting/street-plan.js';
import { Floor } from './sim/floor.js';
import type { Cover, Flight, Tread } from './sim/floor.js';
import type { Lane, Plan, Spot } from './sim/plan.js';
import { Routes } from './sim/routes.js';
import type { Solid } from './sim/shapes.js';
import { benchSeats, stepSeats } from './seats.js';
import { GATES, WAY, wayFloor, waySpots } from './way.js';

export const OUTSIDE = 0;
export const HALL = 1;

const both = (x0: number, x1: number, z0: number, z1: number): Solid[] => [{ x0, x1, z0, z1 }, { x0: -x1, x1: -x0, z0, z1 }];

/** The steps' handrails: pairs of tubes 0.46 m apart round X ±4.2 down the front and Z +5.8 down the ends (src/model/site/steps.ts, not exported there), and half the width they take with their posts. */
const RAIL_X = 4.2;
const END_RAIL_Z = 5.8;
const RAIL_HALF = 0.3;
/** Light poles on the sidewalk (src/model/site/plaza.ts). */
const POLES = [[47, 22.2], [68, 22.2], [96.5, 15.5]] as const;
const FAR_X = 104;

function treads(): Tread[] {
  return stepRows().map((r) => ({ from: r.zIn - STEPS_TOP_Z, to: r.z - STEPS_TOP_Z, y: r.y }));
}

/** The steps go down on three sides, as far to either end as to the front, so one number says how far down a place is. */
export const FRONT: Flight = {
  down: (x, z) => Math.max(z - STEPS_TOP_Z, Math.abs(x) - LANDING_HALF_WIDTH),
  way: (x, z) => (z - STEPS_TOP_Z >= Math.abs(x) - LANDING_HALF_WIDTH ? [0, 1] : [x < 0 ? -1 : 1, 0]),
  treads: treads(),
};

/** The vendors, lamps, bins and posts at the curb: the blocks a walker meets (src/planting/street-plan.ts), and a hand's breadth round them for what is drawn beyond those. */
const CURB: readonly Solid[] = WEST_SIDE.filter((piece) => Math.abs(piece.x) <= FAR_X + 5).flatMap(coresOf).map(({ elements: e }) => {
  const wide = (Math.abs(e[0]) + Math.abs(e[8])) / 2 + 0.12, deep = (Math.abs(e[2]) + Math.abs(e[10])) / 2 + 0.12;
  return { x0: e[12] - wide, x1: e[12] + wide, z0: e[14] - deep, z1: e[14] + deep };
});

const pavement = (x: number, z: number): number => walkWestY(x, z) + PAVING_GAP;

function plazaSolids(): Solid[] {
  return [
    ...[-RAIL_X, RAIL_X].map((x) => ({ x0: x - RAIL_HALF, x1: x + RAIL_HALF, z0: STEPS_TOP_Z - 0.25, z1: STEPS_BOTTOM_Z + 0.4 })),
    ...both(LANDING_HALF_WIDTH - 0.2, 23.9, END_RAIL_Z - RAIL_HALF, END_RAIL_Z + RAIL_HALF),
    ...FOUNTAINS, ...GROVES, ...FACADE_BEDS, ...CURB,
    ...POLES.flatMap(([x, z]) => [x, -x].map((at) => ({ x: at, z, r: 0.12 }))),
    // At the ends of the steps the pavement rises over the last tread toward the facade.
    ...both(21.6, 24.2, STEPS_BACK_Z, 12),
    ...alleeTrees().filter(([x]) => Math.abs(x) < FAR_X + 4).map(([x, z]) => ({ x, z, r: 0.2 })),
  ];
}

function outside(solids: readonly Solid[]): Floor {
  const last = FRONT.treads[FRONT.treads.length - 1]?.to ?? 0;
  return new Floor(
    new Routes(solids, (x, z) => z < CURB_WEST_Z - 0.5 && Math.abs(x) < FAR_X + 3 && z > (Math.abs(x) < 23.4 ? STEPS_BACK_Z + 0.35 : Math.abs(x) < 86 ? 4.6 : 19)),
    (x, z) => (FRONT.down(x, z) < last ? LANDING_Y : pavement(x, z)),
    FRONT, undefined,
    // The gravel round each tree of the rows at the plaza's ends (src/model/site/plaza-trees.ts).
    alleeTrees().map(([x, z]) => ({ x0: x - 0.8, x1: x + 0.8, z0: z - 0.8, z1: z + 0.8, high: 0.01 })),
  );
}

/** The desk's octagon with its corners (src/model/hunt/information-desk.ts: faces 2.84 m from the middle). */
const DESK = 3.02;

/**
 * How far over the hall's own stone the floors beyond its walls lie, from the end walls' outer faces and the west wall's back on: the Belfer Court's flags to the
 * south, the granite of Egypt's entrance to the north, the bare slab of the medieval galleries to the west.
 */
const BEYOND = { south: 0.012, north: 0, west: -0.03 } as const;
const HALL_FLOOR_Z = -33.2;
/** What lies on the hall's stone (src/model/hunt/hall-lobby.ts, mats): the runners along the nave and between the columns, and the mat and the sills of the entrance. */
const MATS: readonly Cover[] = [
  ...([[3.9, 11.25], [-11, -3.75]] as const).map(([x0, x1]) => ({ x0, x1, z0: -13.28, z1: -11.82, high: 0.009 })),
  ...[-2.42, 0, 2.42].map((x) => ({ x0: x - 0.68, x1: x + 0.68, z0: -10.9, z1: -7.75, high: 0.009 })),
  { x0: -3.25, x1: 3.25, z0: -3.05, z1: -1.1, high: 0.005 },
];

function hall(solids: readonly Solid[]): Floor {
  return new Floor(new Routes(solids, (x, z) => {
    if (Math.abs(x) < HALL_X - 0.15 && z > HALL_WEST_Z + 0.3 && z < WALL_BACK_Z - 0.15) return true;
    // Through the three ways out of each end and the west wall's passages, a few steps into what lies behind.
    if (Math.abs(x) < 35 && Math.abs(x) >= HALL_X - 0.15) return Math.abs(z - NAVE_MID_Z) < (END_WAYS.at.at(-1) ?? 0) + END_WAYS.half;
    return z <= HALL_WEST_Z + 0.3 && z > -36.9 && Math.abs(x) > 10.3 && Math.abs(x) < 20;
  }), (x, z) => MAIN_FLOOR_Y + (x < -HALL_END_WALL_X ? BEYOND.south : x > HALL_END_WALL_X ? BEYOND.north : z < HALL_FLOOR_Z ? BEYOND.west : 0), undefined, undefined, MATS);
}

/** How far the piers' and walls' moulded feet and dadoes stand out from them, at most, over the knee. */
const FOOT = 0.1;

function hallSolids(): Solid[] {
  const solids: Solid[] = [{ x: 0, z: NAVE_MID_Z, r: DESK }];
  for (const { z, out } of SIDES) {
    const deep = (from: number, to: number): { z0: number; z1: number } => ({ z0: Math.min(z + out * from, z + out * to), z1: Math.max(z + out * from, z + out * to) });
    // The piers are T-shaped in plan, on a moulded foot, with jambs and flat pillars toward the openings beside them. The four at the middle carry a shelf of flowers toward the nave, the others a flat pillar in line with the end's columns.
    for (const x of PIER_X) {
      const middle = Math.abs(x) < 20, [centre, side] = middle ? [0.4, 0.4] : [0.4, FOOT], s = Math.sign(x), ends = [x - s * (PIER.arm + centre), x + s * (PIER.arm + side)];
      solids.push({ x0: x - PIER.nave - FOOT, x1: x + PIER.nave + FOOT, ...deep(-PIER.proud - FOOT, 0) }, { x0: Math.min(...ends), x1: Math.max(...ends), ...deep(-FOOT, PIER.depth + FOOT) });
      const [at, half, far] = middle ? [x, 0.95, 0.8] : [s * END_COLUMN_X, 0.5, 0.42];
      solids.push({ x0: at - half, x1: at + half, ...deep(-PIER.proud - far, -PIER.proud) });
    }
    // Walls close the side bays but for an opening at either end; four columns stand in the middle bay.
    for (const { x } of [BAYS[0], BAYS[2]].filter((bay) => bay !== undefined)) solids.push({ x0: x - 4.25, x1: x + 4.25, ...deep(EDGE_SET - FOOT, EDGE_SET + 0.9) });
    for (const x of CENTRE_COLUMNS) solids.push({ x, z: z + out * COLUMN_SET, r: 0.5 });
    // Benches along the south bay's walls.
    for (const x of [-15.2, -19.4]) solids.push({ x0: x - 1.15, x1: x + 1.15, ...deep(-0.36, EDGE_SET) });
  }
  // The north bay: a queue's lane of posts and ropes before the east wall and the ticket machines before the west one. At the piers: boards on stands, and litter bins.
  solids.push(
    { x0: 12, x1: 19.85, z0: -12.55, z1: -11.05 }, { x0: 13.3, x1: 17.35, z0: WEST.z - EDGE_SET, z1: WEST.z + 0.35 },
    { x0: 10, x1: 11.1, z0: -11.95, z1: EAST.z }, { x: -11.05, z: -24.5, r: 0.4 }, { x0: -7.25, x1: -6.5, z0: -11.45, z1: -10.35 },
  );
  for (const s of [-1, 1]) {
    for (const z of END_COLUMNS) solids.push({ x: s * END_COLUMN_X, z, r: 0.5 });
    // End walls with the piers between their three ways out, on a slate foot.
    const w = s < 0 ? { x0: -31.75, x1: -30.3 } : { x0: 30.3, x1: 31.75 };
    const half = END_WAYS.half - END_WAYS.lining, edges = [-34, ...END_WAYS.at.flatMap((m) => [NAVE_MID_Z + m - half, NAVE_MID_Z + m + half]), -1];
    for (let k = 0; k < edges.length; k += 2) solids.push({ ...w, z0: edges[k] ?? 0, z1: edges[k + 1] ?? 0 });
  }
  // The walls between the rooms under the balcony, with the frames of the middle bays' arches.
  for (const { ends: [x0, x1], z: [z0, z1] } of CROSSES) solids.push({ x0: x0 - 0.12, x1: x1 + 0.12, z0, z1 });
  // The corner behind the curtain at the north.
  solids.push({ x0: CURTAIN.x - 0.06, x1: HALL_X, z0: CURTAIN.z - 0.06, z1: WALL_BACK_Z });
  // Cupboards for coats behind the north-east pier.
  solids.push({ x0: PIER_X[2], x1: PIER_X[2] + CROSS.half + 0.6, z0: EAST.z + PIER.depth, z1: EAST.z + PIER.depth + 3.75 });
  // The west wall, open to the staircase and to a passage on either side of it; beside the stair it stands forward, with pilasters on moulded feet.
  solids.push(...both(2.5, 7.65, -33.4, -31.58), ...both(7.65, 15.05, -33.4, -31.8), ...both(17.05, 31.7, -33.4, -31.8), ...both(9.3, 10.1, -38, -33));
  // The east wall between the window bays, and two columns inside the entrance.
  solids.push(...both(4.1, 13.7, WALL_BACK_Z - 0.1, -1), ...both(21.55, 30.3, WALL_BACK_Z - 0.1, -1));
  for (const x of [-1.27, 1.27]) solids.push({ x, z: -3.75, r: 0.55 });
  // The seated king on his platform, a pedestal just inside the north gallery, and a krater's just inside the south one.
  solids.push({ x0: KING.south, x1: KING.north, z0: NAVE_MID_Z - KING.half, z1: NAVE_MID_Z + KING.half }, { x: 32.75, z: -15.8, r: 0.6 }, { x0: -34, x1: -32.9, z0: -19.8, z1: -18.75 });
  return solids;
}

/** Clear ways about three metres wide: from the avenue up the steps to the middle door, and from the door to the desk. */
const LANES: readonly Lane[] = [
  { floor: OUTSIDE, x0: -1.55, x1: 1.55, z0: STEPS_BACK_Z, z1: CURB_WEST_Z },
  { floor: HALL, x0: -1.55, x1: 1.55, z0: NAVE_MID_Z + DESK, z1: WALL_BACK_Z + 0.2 },
];

/** Parts of the front that people point at and photograph: arches, columns, the cornice, the banners. */
const FRONT_SIGHTS = [[0, 13, 0], [-15, 11, 0], [15, 11, 0], [-8, 17, 1], [8, 17, 1], [0, 21, 0]] as const;
/** The avenue across the road, for those who sit with the museum behind them. */
const AVENUE_SIGHTS = [[-34, 2.4, 52], [-12, 4, 52], [9, 2, 50], [31, 5, 52], [60, 1.5, 30], [-60, 1.5, 30], [-20, 1.4, 27], [22, 1.4, 26]] as const;
const DOMES = [[0, 21, NAVE_MID_Z], [-17, 21, NAVE_MID_Z], [17, 21, NAVE_MID_Z], [0, 11, WEST.z], [-26, 11, NAVE_MID_Z], [26, 11, NAVE_MID_Z]] as const;

const spot = (floor: number, use: Spot['use'], x: number, z: number, see: Spot['see'], room = 3): Spot => ({ floor, use, x, z, see, room });

const SPOTS: readonly Spot[] = [
  ...([[-14, 22.6], [-6.4, 25.4], [8.6, 22.4], [13.6, 25.8], [-20.5, 24.8], [25.6, 22.6], [-27.4, 22.2], [4.4, 26.6]] as const).map(([x, z]) => spot(OUTSIDE, 'view', x, z, FRONT_SIGHTS)),
  ...([[-10.2, 23.2], [17.6, 23.6], [-3.9, 22.7], [30.2, 25.4]] as const).map(([x, z]) => spot(OUTSIDE, 'portrait', x, z, FRONT_SIGHTS, 2)),
  ...([[-17.2, 21.6], [6, 21.6], [21.8, 25.2], [-24.8, 25.6], [-34, 24.6], [38, 23.4]] as const).map(([x, z]) => spot(OUTSIDE, 'talk', x, z, FRONT_SIGHTS, 4)),
  spot(OUTSIDE, 'view', -29.9, 13.2, [[-38.5, 1, 13.3]], 2),
  spot(OUTSIDE, 'view', 29.9, 12.4, [[38.5, 1, 13.3]], 2),
  ...([[-6.6, 6.3], [6.6, 5.9], [-10.3, 7.4], [10.2, 7.2], [-3.2, 5.1], [3.7, 7.7]] as const).map(([x, z], i): Spot => ({ ...spot(OUTSIDE, i % 3 === 1 ? 'talk' : 'view', x, z, i % 2 === 0 ? FRONT_SIGHTS : AVENUE_SIGHTS), high: true })),
  ...([[-5.2, -12.9], [5.6, -21.9], [-15.2, -15.2], [-20.3, -20.9], [20.4, -13.9], [-5.9, -19.8], [-10.4, -17], [3.4, -11.3], [14.3, -22.15], [-26.6, -14.1], [-22.3, -16.4], [6.3, -14.9], [13.1, -19.7]] as const).map(([x, z]) => spot(HALL, 'view', x, z, DOMES)),
  spot(HALL, 'view', 9.7, -15.3, [[KING.back - 0.6, MAIN_FLOOR_Y + 3, NAVE_MID_Z]]),
  ...([[-8.3, -13.2], [8.4, -13.1], [-8.5, -22], [8.3, -22.1]] as const).map(([x, z]) => spot(HALL, 'flowers', x, z, [[x < 0 ? -8.64 : 8.64, 6.6, z > NAVE_MID_Z ? EAST.z - PIER.proud : WEST.z + PIER.proud]], 2)),
  ...([[-11.9, -19.8], [11.8, -13.6], [18.9, -21.4], [-18.3, -11.9], [15.9, -21.3], [-6.1, -28.6], [11.8, -21.1], [22.4, -18.8], [-6.7, -15.6], [4.4, -13.1], [8.7, -16.6]] as const).map(([x, z]) => spot(HALL, 'talk', x, z, DOMES, 4)),
  // At the counter's other faces, and at three of the five ticket machines.
  ...([[-1, 0], [-0.71, 0.71], [-0.71, -0.71], [0, -1], [0.71, -0.71]] as const).map(([x, z]) => spot(HALL, 'counter', x * 3.47, NAVE_MID_Z + z * 3.47, [[x * 1.4, MAIN_FLOOR_Y + 1.55, NAVE_MID_Z + z * 1.4], [x * 2.6, MAIN_FLOOR_Y + 1.1, NAVE_MID_Z + z * 2.6]], 2)),
  ...[0, 2, 4].map(kioskX).map((x) => spot(HALL, 'ticket', x, TICKETS.line, [[x, MAIN_FLOOR_Y + 1.42, WEST.z + 0.2]], 2)),
  ...([[4.3, -6.5], [-4.6, -6.2], [5.2, -16.1], [15.8, -6.2], [-3.9, -23.4], [2.8, -8.2], [-3.1, -7.9], [10.9, -22.7]] as const).map(([x, z]) => spot(HALL, 'map', x, z, DOMES, 2)),
  ...([[33.2, -17.6], [-33.3, -17.3], [15.9, -35.2], [-15.9, -35.1], [27.9, -14.7], [-23.9, -29.4], [28.9, -29.4], [-13.2, -29.6]] as const).map(([x, z]) => spot(HALL, 'far', x, z, [[Math.sign(x) * 38, 5.4, z - 4], [x, 5.6, -40]], 3)),
];

export function museumPlan(): Plan {
  const plaza = plazaSolids(), within = hallSolids();
  return {
    floors: [outside(plaza), hall(within), wayFloor(FRONT, pavement, plaza, within, MATS)],
    lanes: LANES,
    spots: [...SPOTS, ...waySpots(FRONT_SIGHTS, DOMES)],
    wayFloor: WAY,
    gates: GATES,
    seats: stepSeats(FRONT.treads),
    benches: benchSeats(),
    seatFloor: OUTSIDE,
    // People arrive from the ticket machines on the west. Let the line turn
    // back that way, leaving the path from the king to the desk open (P1).
    line: Array.from({ length: 7 }, (_, i) => {
      const turn = 0.2 * i, radius = 4.3;
      return { x: 3.42 + radius * Math.sin(turn), z: NAVE_MID_Z - radius * (1 - Math.cos(turn)), yaw: turn - Math.PI / 2 };
    }),
    lineFloor: HALL,
    staff: [{ x: 1.5, z: NAVE_MID_Z + 0.05, yaw: Math.PI / 2 }, { x: -0.35, z: NAVE_MID_Z + 1.48, yaw: -0.2 }],
    ends: [{ x: -FAR_X, z0: 21.6, z1: 27.4 }, { x: FAR_X, z0: 21.6, z1: 27.4 }],
    sights: [...AVENUE_SIGHTS],
  };
}
