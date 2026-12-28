/**
 * What stands along Fifth Avenue and the side streets, by rule: the curb's furniture, the street trees, the vendors and the parked cars, in the world frame.
 * Everything here is a choice, right in kind, spacing and side of the street but not surveyed, but for the signal posts before the steps (Schneider 2019) and
 * the vendors' umbrellas along the curb (Hałun 2023). No tree and no parked car stands on the far side between X −16 and 40, so the museum's front is clear
 * from the sidewalk opposite, and no vendor stands before the steps.
 */
import { Matrix4, Vector3 } from 'three';

import { CURB_EAST_Z, CURB_WEST_Z, SITE_MAX_X, SITE_MIN_X } from '../model/frame.js';
import { CROSS_STREETS_X, CROSS_STREET_HALF_WIDTH, PAVING_GAP } from '../model/site/ground.js';
import { seeded } from '../model/site/random.js';
import { CANOPY_OVER, FRONTS, doorOf } from './city-plan.js';
import type { Rgb } from './crown.js';
import { STREETS, avenueRoadY, avenueWalkEastY, avenueWalkWestY, cityY } from './land.js';
import type { PlantedShape } from './plants.js';
import { BASKET, BOLLARD, BUS_STOP, HYDRANT, LETTER_BOX, MANHOLE, PARKING_SIGN, PLAZA_LIGHT, SIGNAL_NORTH, SIGNAL_SOUTH, STREET_LAMP, mast } from './street-pieces.js';
import type { Piece, Placed } from './street-pieces.js';
import { ART_A, ART_B, ART_C, CART_BLUE, CART_RED } from './vendors.js';

/** The furniture, trees and parked cars run this far up and down the avenue, metres; past it they are too small to see from the plaza. */
export const RUN = 640;
/** The avenue's corners: the site's own cross streets, and the city's beyond it. */
export const CORNERS: readonly number[] = [...STREETS.map((s) => s.at).filter((x) => Math.abs(x) < RUN && (x < SITE_MIN_X || x > SITE_MAX_X)), ...CROSS_STREETS_X].sort((a, b) => a - b);
const CLEAR = { from: -16, to: 40 } as const;
const onSite = (x: number): boolean => x > SITE_MIN_X && x < SITE_MAX_X;
const near = (x: number, list: readonly number[], reach: number): boolean => list.some((at) => Math.abs(x - at) < reach);

/** Things at a curb stand this far behind its face. */
const SETBACK = 0.8;
const WEST_Z = CURB_WEST_Z - SETBACK;
const EAST_Z = CURB_EAST_Z + SETBACK;

const west = (piece: Piece, x: number, z = WEST_Z, turn = 0): Placed => ({ piece, x, y: avenueWalkWestY(x, z), z, turn });
const east = (piece: Piece, x: number, z = EAST_Z, turn = 0): Placed => ({ piece, x, y: avenueWalkEastY(x, z), z, turn });

// ---------------------------------------------------------------- the museum's side, where visitors walk

/** Posts before each crossing: the one south of it stops the traffic, the one north of it points it south. */
const WEST_SIGNALS_SOUTH: readonly number[] = CROSS_STREETS_X.map((c) => c - 7.9);
const WEST_SIGNALS_NORTH: readonly number[] = CROSS_STREETS_X.filter((c) => c < 150).map((c) => c + 7.5);
/** The vendors: carts nearest the steps, then the artists' tables. They face the plaza, their backs to the traffic. */
const VENDORS: readonly (readonly [Piece, number])[] = [
  [CART_RED, 26.5], [CART_BLUE, 32], [ART_A, 53.4], [ART_B, 56.5], [CART_RED, 65.5], [ART_C, 97], [CART_BLUE, 146],
  [CART_BLUE, -27.5], [CART_RED, -33.2], [ART_C, -45.2], [ART_A, -48.3], [ART_B, -51.4], [CART_RED, -60.5], [CART_RED, -99], [ART_A, -146],
];

/** Everything at the museum's curb. It is part of the model (src/model/site/plaza.ts), so a walker goes round it. */
export const WEST_SIDE: readonly Placed[] = [
  ...WEST_SIGNALS_SOUTH.map((x) => west(SIGNAL_SOUTH, x, 28.3)),
  ...WEST_SIGNALS_NORTH.map((x) => west(SIGNAL_NORTH, x, 28.3)),
  ...[-141, -118, -66, -39, 40, 61, 106, 135].map((x) => west(STREET_LAMP, x, WEST_Z, Math.PI)),
  ...VENDORS.map(([piece, x]) => {
    const spot = west(piece, x, 27.5, Math.PI);
    // Set the cart and its walk block on the finished granite.
    return piece === CART_RED || piece === CART_BLUE ? { ...spot, y: spot.y + PAVING_GAP } : spot;
  }),
  ...[-56.5, 49.8, 128].map((x) => west(HYDRANT, x)),
  ...[-91.4, -69.3, -12.2, 11.6, 69.8, 92].map((x) => west(BASKET, x)),
  ...[-20.5, 100.5].map((x) => west(BUS_STOP, x, WEST_Z, Math.PI / 2)),
  // Steel posts keep cars off the plaza at its two ends.
  ...[-150.2, 150.6].flatMap((x) => [22.6, 24.1, 25.6, 27.1, 28.4].map((z) => west(BOLLARD, x, z))),
];

/** The main block a walker meets inside each piece's faces, which are drawn only: half its width, its foot, its top and half its depth, metres. */
const CORES: ReadonlyMap<Piece, readonly [number, number, number, number]> = new Map([
  [SIGNAL_SOUTH, [0.05, 0, 2.3, 0.05]], [SIGNAL_NORTH, [0.05, 0, 2.3, 0.05]], [STREET_LAMP, [0.07, 0, 2.3, 0.07]], [PLAZA_LIGHT, [0.04, 0, 2.3, 0.04]], [BUS_STOP, [0.024, 0, 2.3, 0.024]],
  [HYDRANT, [0.075, 0, 0.68, 0.075]], [BASKET, [0.16, 0, 0.58, 0.16]], [BOLLARD, [0.055, 0, 0.88, 0.055]],
  ...[CART_RED, CART_BLUE].map((cart): [Piece, [number, number, number, number]] => [cart, [0.93, 0.36, 1.04, 0.4]]),
  ...[ART_A, ART_B, ART_C].map((stand): [Piece, [number, number, number, number]] => [stand, [1.16, 0.02, 0.74, 0.37]]),
]);
/** Places a metre cube that stands on its base (src/model/site/tiles.ts, UNIT_BLOCK) as that block, or gives null for a piece without one. */
export function coreOf({ piece, x, y, z, turn }: Placed): Matrix4 | null {
  const core = CORES.get(piece);
  if (core === undefined) return null;
  const [wide, foot, top, deep] = core;
  return new Matrix4().makeRotationY(turn).scale(new Vector3(2 * wide, top - foot, 2 * deep)).setPosition(x, y + foot, z);
}

/** The carts also stop a walker at the grip and bottle. Keep each block inside its fitting so the corners of the cart stay open. */
export function coresOf(thing: Placed): Matrix4[] {
  const body = coreOf(thing);
  if (body === null) return [];
  const { piece, x, y, z, turn } = thing;
  if (piece !== CART_RED && piece !== CART_BLUE) return [body];
  const at = new Matrix4().makeRotationY(turn).setPosition(x, y, z);
  return [
    body,
    at.clone().multiply(new Matrix4().makeScale(0.044, 0.024, 0.572).setPosition(-1.39, 0.838, 0)),
    at.multiply(new Matrix4().makeScale(0.2, 0.29, 0.18).setPosition(1.13, 0.225, -0.12)),
  ];
}

// ---------------------------------------------------------------- the far side

/** Doors with a canopy to the curb, where nothing else stands. */
const DOORS: readonly number[] = FRONTS.filter((f) => f[4] > CANOPY_OVER).map(doorOf);
const MASTS: readonly number[] = CORNERS.map((c) => c - CROSS_STREET_HALF_WIDTH - 4.1);
/** The street that meets the avenue at each corner: 82nd runs to the museum's steps, and they count up to the north. */
const STREET_NAMES: readonly string[] = CORNERS.map((_, k) => `E ${String(82 + k - CORNERS.indexOf(0))} St`);
const EAST_LAMPS: readonly number[] = CORNERS.flatMap((c) => [c + 30, c + 57]).filter((x) => !near(x, DOORS, 2) && !near(x, CORNERS, 13));
const EAST_HYDRANTS: readonly number[] = CORNERS.map((c, k) => c + (k % 2 === 0 ? 43.5 : 68)).filter((x) => !near(x, DOORS, 3) && !near(x, CORNERS, 9));

export const EAST_SIDE: readonly Placed[] = [
  ...MASTS.map((x, k) => east(mast(STREET_NAMES[k] ?? ''), x)),
  ...EAST_LAMPS.map((x) => east(STREET_LAMP, x)),
  ...EAST_HYDRANTS.map((x) => east(HYDRANT, x, EAST_Z, Math.PI)),
  ...CORNERS.flatMap((c) => [c - 11.6, c + 10.4]).map((x) => east(BASKET, x, EAST_Z + 0.1)),
  ...CORNERS.filter((_, k) => k % 2 === 1).map((c) => east(LETTER_BOX, c + 12.2, EAST_Z + 0.1)),
  ...CORNERS.flatMap((c) => [c + 21, c + 48.6]).filter((x) => onSite(x) && !near(x, DOORS, 1.5)).map((x) => east(PARKING_SIGN, x, EAST_Z - 0.2)),
];

/** Iron covers in the roadway, off the wheels' tracks. */
export const COVERS: readonly Placed[] = CORNERS.flatMap((c) => [[c - 3.2, 34.6], [c + 14.5, 37.4], [c + 39, 31.8], [c + 61, 40.2]]).map(([x = 0, z = 0]) => ({ piece: MANHOLE, x, y: avenueRoadY(x, z) + 0.006, z, turn: 0 }));

/** Young planes along the far curb and in the side streets, each in its own square of earth. */
export const STREET_TREES: readonly PlantedShape[] = ((): PlantedShape[] => {
  const random = seeded(1907);
  const out: PlantedShape[] = [];
  const plant = (x: number, y: number, z: number, scale: number, open = 1): void => {
    const light = open * (0.88 + 0.24 * random());
    const warm = 0.12 * (random() - 0.5);
    out.push({ x, y, z, scale, yaw: random() * Math.PI * 2, shape: out.length % 3, tint: [light * (1 + warm), light, light * (1 - warm)] });
  };
  for (let x = -RUN + 4; x < RUN; x += 8.9) {
    const at = x + 1.6 * (random() - 0.5);
    if (near(at, CORNERS, 12.6) || near(at, DOORS, 3) || near(at, EAST_LAMPS, 2.4) || near(at, MASTS, 3) || near(at, EAST_HYDRANTS, 1.6) || (at > CLEAR.from && at < CLEAR.to)) continue;
    plant(at, avenueWalkEastY(at, 44.4), 44.4, 0.78 + 0.26 * random());
  }
  for (const c of CROSS_STREETS_X) {
    for (const side of [-1, 1]) {
      for (let z = 58.5; z < 178; z += 9.3) {
        const [jitter, gap] = [random(), random()];
        if (gap < 0.06) continue;
        const x = c + side * (CROSS_STREET_HALF_WIDTH + 1);
        // Leaves know no houses (./leaf-material.ts), so the street's shade is in their colour: deep along the south side, half the sky gone along the north.
        plant(x, cityY(x, z), z + 1.4 * (jitter - 0.5), 0.86 + 0.24 * random(), side < 0 ? 0.5 : 0.78);
      }
    }
  }
  return out;
})();

// ---------------------------------------------------------------- parked cars

export interface Car {
  /** Its place in ./vehicles.ts's list. */
  readonly kind: number;
  /** Its paint, linear. */
  readonly paint: Rgb;
}
interface ParkedCar extends Car {
  readonly x: number;
  readonly z: number;
  /** Radians about Y that turn its front from +X. */
  readonly turn: number;
}

/** The city's cars: most of them black, white or grey. */
const PAINTS: readonly (readonly [share: number, paint: Rgb])[] = [
  [0.3, [0.012, 0.012, 0.013]], [0.22, [0.6, 0.6, 0.585]], [0.15, [0.33, 0.34, 0.35]], [0.13, [0.075, 0.077, 0.08]], [0.07, [0.02, 0.045, 0.12]], [0.05, [0.2, 0.014, 0.013]], [0.04, [0.02, 0.05, 0.035]], [0.04, [0.33, 0.29, 0.22]],
];
/** A cab's yellow. */
export const YELLOW: Rgb = [0.78, 0.4, 0.01];
export function paintOf(r: number): Rgb {
  let sum = 0;
  for (const [share, paint] of PAINTS) {
    sum += share;
    if (r < sum) return paint;
  }
  return [0.012, 0.012, 0.013];
}

/** Cars at the far curb of the avenue, all facing south, and along both curbs of the side streets, which run one way by turns. */
export const PARKED: readonly ParkedCar[] = ((): ParkedCar[] => {
  const random = seeded(1953);
  const out: ParkedCar[] = [];
  const kindOf = (r: number): [number, number] => (r < 0.42 ? [0, 4.9] : r < 0.93 ? [1, 5.2] : [4, 6.3]);
  let x = -RUN;
  while (x < RUN) {
    const [kind, length] = kindOf(random());
    const [gap, colour, empty, off] = [random(), random(), random(), random()];
    const at = x + length / 2;
    x += length + 0.8 + 0.9 * gap;
    const reach = length / 2;
    if (near(at, CORNERS, 12.4 + reach) || near(at, EAST_HYDRANTS, 3.6 + reach) || near(at, DOORS, 1.6 + reach) || (at > CLEAR.from - reach && at < CLEAR.to + reach) || empty < 0.1) continue;
    out.push({ kind, paint: kind === 4 ? [0.55, 0.55, 0.54] : paintOf(colour), x: at, z: CURB_EAST_Z - 1.22 - 0.12 * off, turn: Math.PI });
  }
  CROSS_STREETS_X.forEach((c, k) => {
    for (const side of [-1, 1]) {
      let z = 57 + 3 * random();
      while (z < 176) {
        const [kind, length] = kindOf(random() * 0.95);
        const [gap, colour, empty] = [random(), random(), random()];
        const at = z + length / 2;
        z += length + 0.8 + 1.2 * gap;
        if (empty < 0.12) continue;
        out.push({ kind, paint: kind === 4 ? [0.5, 0.42, 0.3] : paintOf(colour), x: c + side * (CROSS_STREET_HALF_WIDTH - 1.18), z: at, turn: k % 2 === 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
    }
  });
  return out;
})();
