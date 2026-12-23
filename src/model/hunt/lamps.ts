/**
 * The Great Hall's electric light, for the light tracer: every lamp the model shows, and none that it does not (interior-images.md #P1, #P2).
 * By day the light through the domes leads, and these only warm what it leaves in shade. The page draws no lamp's light live. World metres; a lamp with
 * `aim` throws its light in a cone of half-angle `angle` (radians) toward that place, any other one all round. Lumens are of the fitting as fixed, and all
 * of them are estimates. The places here also hang the fittings themselves (./hall-lamps.ts, ./hall-ends.ts).
 */
import type { Lamp } from '../lamps.js';
import { HALL_WEST_Z, HALL_X, MAIN, NAVE_MID_Z, SECOND, SLAB, WALL_BACK_Z } from './dims.js';
import { BAYS, END_BAY, END_CASES, KING, PIER, SIDE_CASES, SIDES, SPRING, VAULT, WAY, WEST } from './hall-dims.js';

/**
 * What the lamps look like to an eye settled on the daylight beside them, in which the photographs show the stone barely warmer than by day (P2): the
 * spotlights nearly white, the glass bowls and the bars a little warmer, the cases yellow.
 */
const WHITE = '#fff6ea';
const SOFT = '#fff2dd';
const WARM = '#fff0d6';
const AMBER = '#ffdf9e';

/** An opal pendant: the middle of its bowl, the ceiling its chains hang from, and its light. */
export interface Pendant {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ceiling: number;
  readonly lumens: number;
  /** How much larger it is than the ones under the balcony. */
  readonly size: number;
}
const LOW_CEILING = SECOND - SLAB;
const pendant = (x: number, y: number, z: number, ceiling: number, lumens = 800, size = 1): Pendant => ({ x, y, z, ceiling, lumens, size });
const across = (at: readonly number[], put: (v: number) => readonly Pendant[]): Pendant[] => at.flatMap((v) => put(v));

/** The middles of the aisles under the balcony, east and west. */
const aisle = (side: typeof WEST): number => (side.z + side.out * PIER.depth + side.back) / 2;
const AISLE_Z = SIDES.map(aisle);

/**
 * Three across each end bay behind the columns (P1: 28 m from the middle, the outer ones 5.06 m from the axis), a pair in each side bay's aisles, two before the
 * wall under the stair (interior-images.md #156: 4.9 m from the axis, in the row of the bays beside), and a larger one
 * over each corner of the balcony, 1.13 m across and 3.4 m over its floor (interior-images.md #151). The end bays' are the stronger: the terracotta behind them has
 * an eighth (P2) to half (P1) of the light of the stone in the nave.
 */
export const PENDANTS: readonly Pendant[] = [
  ...across([-28, 28], (x) => [-5.06, 0, 5.06].map((e) => pendant(x, 8.55, NAVE_MID_Z + e, LOW_CEILING, 1600))),
  ...across([-20.8, -13.9, 13.9, 20.8], (x) => AISLE_Z.map((z) => pendant(x, 8.55, z, LOW_CEILING))),
  ...across([-4.9, 4.9], (x) => [pendant(x, 8.55, aisle(WEST), LOW_CEILING)]),
  ...across([-28.9, 28.9], (x) => AISLE_Z.map((z) => pendant(x, SECOND + 3.48, z, SPRING + 2.45, 900, 1.53))),
];
export const BOWL_R = 0.37;

/**
 * A pair of small spotlights on each haunch of the vaults behind the long walls' arches: where they are fixed, and the vault's inward normal there. On the west they
 * hang close behind the arch, on the east over the middle of the balcony (interior-images.md #151 and #160; P2, 28 degrees up the north bay's west vault).
 */
export interface SpotPair {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  /** What each of the two looks at. */
  readonly aims: readonly (readonly [number, number, number])[];
}
const HAUNCH = (30 * Math.PI) / 180;
/** The bouquets of the four niches, and the one on the desk. */
export const NICHE_FLOWERS: readonly (readonly [number, number, number])[] = SIDES.flatMap((side) => [-1, 1].map((s) => [s * 8.64, MAIN + 2.35, side.z - side.out * (PIER.proud + 0.1)] as const));
export const DESK_FLOWERS = [0, MAIN + 2.7, NAVE_MID_Z] as const;
/** The breast of the seated king (./hall-pharaoh.ts): one strong beam reaches him from before, over his right side (P2), and two from behind (P1). */
const BREAST = [KING.back - 0.7, MAIN + 2.3, NAVE_MID_Z] as const;

export const SPOT_PAIRS: readonly SpotPair[] = SIDES.flatMap((side) => BAYS.flatMap((bay) => [-1, 1].map((s): SpotPair => {
  const [rx, ry] = [(VAULT.half * bay.half) / (BAYS[0]?.half ?? 1), VAULT.rise];
  const [nx, ny] = [(-s * Math.cos(HAUNCH)) / rx, -Math.sin(HAUNCH) / ry];
  const l = Math.hypot(nx, ny);
  // In the middle bay one lights the flowers in the far niche across the nave and the other the desk or the king; in the others both light the floor, or him.
  const niche = NICHE_FLOWERS.find(([x, , z]) => Math.sign(x) === -s && Math.sign(z - NAVE_MID_Z) === -side.out);
  const floor = [bay.x - s * 2.5, MAIN, NAVE_MID_Z - side.out * 3] as const;
  return {
    x: bay.x + s * rx * Math.cos(HAUNCH), y: SPRING + ry * Math.sin(HAUNCH), z: side.z + side.out * (side === WEST ? PIER.depth + 0.5 : WAY), nx: nx / l, ny: ny / l,
    aims: bay.x === 0 && niche !== undefined ? [niche, side === WEST && s < 0 ? BREAST : DESK_FLOWERS] : [floor, bay.x > 0 && s > 0 ? BREAST : [bay.x + s * 1.5, MAIN, NAVE_MID_Z]],
  };
})));
/** How far a spotlight's face stands out from the vault, and how far apart the two of a pair are. */
export const SPOT_REACH = 0.3;
export const SPOT_GAP = 0.4;

/** A short bar of light on the cornice of the cases under each west arch, which shines up its terracotta (P2, at the north bay's): its middle, and its size. */
export const BARS: readonly (readonly [number, number, number])[] = BAYS.filter((bay) => bay.x !== 0).map((bay) => [bay.x, SECOND + SIDE_CASES.top * SIDE_CASES.west.high + 0.055, WEST.back + 0.36] as const);
export const BAR = { long: 0.64, high: 0.1, deep: 0.08 } as const;

/**
 * The small lamps in a row behind the cornice of the cases across each end, which shine up the painted disc and leave the ring before it dark: its foot is three times as
 * bright as its middle (P1), five times as bright as its head (P2). How far from the nave's middle they stand, their |x| and the height they stand at.
 */
export const ROWS = { at: [-3.75, -2.25, -0.75, 0.75, 2.25, 3.75], x: END_BAY.cases + 0.24, y: SECOND + END_CASES.top } as const;
const rows: Lamp[] = [-1, 1].flatMap((s) => ROWS.at.map((k): Lamp => {
  const [x, y, z] = [s * ROWS.x, ROWS.y + 0.06, NAVE_MID_Z + k];
  return { x, y, z, colour: WARM, lumens: 800, radius: 0.04, aim: [s * END_BAY.recess, y + 1.6, z], angle: 1.1 };
}));

/** The small floodlight at each end of a case front's cornice: how far from the nave's middle it stands, its height and its |x| (P1, P2). */
export const FLOODS = { out: 6.02, y: SECOND + END_CASES.top + 0.2, x: END_BAY.cases + 0.12 } as const;
const floods: Lamp[] = [-1, 1].flatMap((s) => [-1, 1].map((k): Lamp => {
  const [x, y, z] = [s * (FLOODS.x + 0.08), FLOODS.y + 0.05, NAVE_MID_Z + k * FLOODS.out];
  return { x, y, z, colour: WARM, lumens: 400, radius: 0.05, aim: [s * END_BAY.recess, y + 4, z - k * 0.5], angle: 0.7 };
}));

const bars: Lamp[] = BARS.map(([x, y, z]): Lamp => ({ x, y: y + 0.06, z, colour: WARM, lumens: 700, radius: 0.05, aim: [x, y + 3, z - 0.3], angle: 1.3 }));

/** The cases' own light, from under their heads, which spills on the balcony before them. */
const cases: Lamp[] = [-1, 1].flatMap((s) => [-4.9, -1.65, 1.65, 4.9].map((k): Lamp => {
  const [x, y, z] = [s * (END_BAY.cases - 0.05), SECOND + 1.95, NAVE_MID_Z + k];
  return { x, y, z, colour: AMBER, lumens: 250, radius: 0.25, aim: [x - s * 2, y - 1.15, z], angle: 1.2 };
}));

/**
 * Narrow beams on the flowers and the king, wide ones on the floor. The wide ones are weak: by day no photograph shows their pools of light, and the traced light's probes are too far
 * apart to keep a strong beam off the vault that its lamp hangs on.
 */
const spots: Lamp[] = SPOT_PAIRS.flatMap(({ x, y, z, nx, ny, aims }) => aims.map((aim, k): Lamp => ({
  x: x + nx * SPOT_REACH, y: y + ny * SPOT_REACH, z: z + (k - 0.5) * SPOT_GAP, colour: WHITE, radius: 0.05, aim, ...(aim === BREAST ? (x < 0 ? { lumens: 3000, angle: 0.11 } : { lumens: 1500, angle: 0.15 }) : aim[1] > MAIN ? { lumens: 1000, angle: 0.15 } : { lumens: 600, angle: 0.55 }),
})));

/** Every electric light of the Great Hall. */
export const HALL_LAMPS: readonly Lamp[] = [
  ...PENDANTS.map(({ x, y, z, lumens, size }): Lamp => ({ x, y, z, colour: SOFT, lumens, radius: BOWL_R * size })),
  ...bars,
  ...cases,
  ...floods,
  ...rows,
  ...spots,
];

/** The plan the lamps stand in, for the test that keeps them inside the hall. */
export const LAMP_PLAN = { x: HALL_X, west: HALL_WEST_Z, east: WALL_BACK_Z } as const;
