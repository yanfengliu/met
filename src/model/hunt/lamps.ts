/**
 * The Great Hall's electric light, for the light tracer: every lamp the model shows, and none that it does not (interior-images.md #P1, #P2).
 * By day the light through the domes leads, and these only warm what it leaves in shade. The page draws no lamp's light live. World metres; a lamp with
 * `aim` throws its light in a cone of half-angle `angle` (radians) toward that place, any other one all round. Lumens are of the fitting as fixed, and all
 * of them are estimates. The places here also hang the fittings themselves (./hall-lamps.ts, ./hall-ends.ts).
 */
import type { Lamp } from '../lamps.js';
import { HALL_WEST_Z, HALL_X, MAIN, NAVE_MID_Z, SECOND, SLAB, WALL_BACK_Z } from './dims.js';
import { ARCH_R, BAYS, END_BAY, PIER, SIDES, SILL_TOP, SPRING, WALL_ARCH_HALF, WEST } from './hall-dims.js';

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
}
const LOW_CEILING = SECOND - SLAB;
const pendant = (x: number, y: number, z: number, ceiling: number, lumens = 800): Pendant => ({ x, y, z, ceiling, lumens });
const across = (at: readonly number[], put: (v: number) => readonly Pendant[]): Pendant[] => at.flatMap((v) => put(v));

/** The middles of the aisles under the balcony, east and west. */
const AISLE_Z = SIDES.map((side) => (side.z + side.out * PIER.depth + side.back) / 2);

/**
 * Three across each end bay behind the columns (P2: 28.2 m from the middle, 4.4 m over the floor), a pair in each side bay's aisles, and one over each corner of
 * the balcony, which P2 shows through the passage. The end bays' are the stronger: the terracotta behind them has an eighth (P2) to half (P1) of the light of the
 * stone in the nave.
 */
export const PENDANTS: readonly Pendant[] = [
  ...across([-28.2, 28.2], (x) => [-23.3, NAVE_MID_Z, -11.95].map((z) => pendant(x, 8.55, z, LOW_CEILING, 1600))),
  ...across([-20.8, -13.9, 13.9, 20.8], (x) => AISLE_Z.map((z) => pendant(x, 8.55, z, LOW_CEILING))),
  ...across([-28.9, 28.9], (x) => AISLE_Z.map((z) => pendant(x, 13.75, z, SPRING + 2.42))),
];
export const BOWL_R = 0.37;

/** A pair of small spotlights on a barrel vault behind the long walls' arches, one on each haunch (P1, P2): where they are fixed, and the vault's inward normal there. */
export interface SpotPair {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  /** What each of the two looks at. */
  readonly aims: readonly (readonly [number, number, number])[];
}
const HAUNCH = (31 * Math.PI) / 180;
/** The bouquets of the four niches, and the one on the desk. */
export const NICHE_FLOWERS: readonly (readonly [number, number, number])[] = SIDES.flatMap((side) => [-1, 1].map((s) => [s * 8.64, MAIN + 2.1, side.z - side.out * (PIER.proud + 0.4)] as const));
export const DESK_FLOWERS = [0, MAIN + 2.7, NAVE_MID_Z] as const;

export const SPOT_PAIRS: readonly SpotPair[] = SIDES.flatMap((side) => BAYS.flatMap((bay) => [-1, 1].map((s): SpotPair => {
  const [rx, ry] = [WALL_ARCH_HALF + 0.05, ARCH_R + 0.05];
  const [nx, ny] = [(-s * Math.cos(HAUNCH)) / rx, -Math.sin(HAUNCH) / ry];
  const l = Math.hypot(nx, ny);
  // In the middle bay one lights the flowers in the far niche across the nave and the other the desk; in the others both light the floor.
  const niche = NICHE_FLOWERS.find(([x, , z]) => Math.sign(x) === -s && Math.sign(z - NAVE_MID_Z) === -side.out);
  const floor = [bay.x - s * 2.5, MAIN, NAVE_MID_Z - side.out * 3] as const;
  return {
    x: bay.x + s * rx * Math.cos(HAUNCH), y: SPRING + ry * Math.sin(HAUNCH), z: side.z + side.out * (PIER.depth + 0.47), nx: nx / l, ny: ny / l,
    aims: bay.x === 0 && niche !== undefined ? [niche, DESK_FLOWERS] : [floor, [bay.x + s * 1.5, MAIN, NAVE_MID_Z]],
  };
})));
/** How far a spotlight's face stands out from the vault, and how far apart the two of a pair are. */
export const SPOT_REACH = 0.3;
export const SPOT_GAP = 0.44;

/** A short bar of light on the cornice under each west lunette, which shines up its plaster (P2, at the north bay's): its middle, and its size. */
export const BARS: readonly (readonly [number, number, number])[] = BAYS.filter((bay) => bay.x !== 0).map((bay) => [bay.x, SPRING + SILL_TOP + 0.055, WEST.back + 0.28] as const);
export const BAR = { long: 0.64, high: 0.1, deep: 0.08 } as const;

/** The small floodlight at each end of a case front's cornice: how far from the nave's middle it stands, its height and its |x| (P1, P2). */
export const FLOODS = { out: 6.88, y: SECOND + 3.34 + 0.2, x: END_BAY.cases + 0.12 } as const;
const floods: Lamp[] = [-1, 1].flatMap((s) => [-1, 1].map((k): Lamp => {
  const [x, y, z] = [s * (FLOODS.x + 0.08), FLOODS.y + 0.05, NAVE_MID_Z + k * FLOODS.out];
  return { x, y, z, colour: WARM, lumens: 400, radius: 0.05, aim: [s * END_BAY.recess, y + 4, z - k * 0.5], angle: 0.7 };
}));

const bars: Lamp[] = BARS.map(([x, y, z]): Lamp => ({ x, y: y + 0.06, z, colour: WARM, lumens: 450, radius: 0.05, aim: [x, y + 3, z - 0.3], angle: 1.3 }));

/** The cases' own light, which spills on the balcony before them. */
const cases: Lamp[] = [-1, 1].flatMap((s) => [-4.9, -1.65, 1.65, 4.9].map((k): Lamp => {
  const [x, y, z] = [s * (END_BAY.cases - 0.05), SECOND + 1.95, NAVE_MID_Z + k];
  return { x, y, z, colour: AMBER, lumens: 250, radius: 0.25, aim: [x - s * 2, y - 0.9, z], angle: 1.2 };
}));

const spots: Lamp[] = SPOT_PAIRS.flatMap(({ x, y, z, nx, ny, aims }) => aims.map((aim, k): Lamp => ({
  x: x + nx * SPOT_REACH, y: y + ny * SPOT_REACH, z: z + (k - 0.5) * SPOT_GAP, colour: WHITE, lumens: 1500, radius: 0.05, aim, angle: aim[1] > MAIN ? 0.15 : 0.4,
})));

/** Every electric light of the Great Hall. */
export const HALL_LAMPS: readonly Lamp[] = [
  ...PENDANTS.map(({ x, y, z, lumens }): Lamp => ({ x, y, z, colour: SOFT, lumens, radius: BOWL_R })),
  ...bars,
  ...cases,
  ...floods,
  ...spots,
];

/** The plan the lamps stand in, for the test that keeps them inside the hall. */
export const LAMP_PLAN = { x: HALL_X, west: HALL_WEST_Z, east: WALL_BACK_Z } as const;
