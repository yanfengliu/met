/**
 * The city round the park as plain boxes, metres in the world frame. Which of them are true:
 *   Measured (docs/research/surroundings.md): the fronts on Fifth Avenue from East 78th to 87th Street, their widths, depths, roofs and floors [V2]; the
 *     cross streets between them [V3]; the landmarks' places and heights [V12], their plans rounded to rectangles.
 *   Generic filler, right in kind and scale only: every other house. Blocks are cut into lots as the Upper East Side's are: apartment houses on the avenues,
 *     town houses on the side streets with yards between their backs; Midtown and the Upper West Side likewise, coarser with distance.
 */
import { EAST_LINE_Z } from '../model/site/ground.js';
import { seeded } from '../model/site/random.js';
import { AVENUES, PARK, PARK_WEST, RIVER, STREETS, avenueWalkEastY, cityY, wildY } from './land.js';

/** How a wall is drawn (./city-material.ts). */
export const STYLE = { stone: 0, brick: 1, house: 2, slab: 3, glass: 4, plain: 5, hedge: 6 } as const;
type Rgb = readonly [number, number, number];

export interface House {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  /** The ground at its door, and its height over that. */
  readonly y: number;
  readonly h: number;
  readonly style: number;
  /** The wall's reflectance. */
  readonly tint: Rgb;
  readonly seed: number;
  /** Which walls have windows: 1 toward the park, 2 away from it, 4 south, 8 north. */
  readonly open: number;
  /** The house a box belongs to, itself or the one it stands on: its middle by X, its front by Z, its roof by Y. It sinks with that (./city-sun.ts). */
  readonly host: Host;
}
type Host = readonly [x: number, front: number, roof: number];

export interface Tank {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
  readonly host: Host;
}

const LIMESTONE: Rgb = [0.5, 0.455, 0.375];
const STONES: readonly Rgb[] = [LIMESTONE, [0.47, 0.425, 0.35], [0.54, 0.495, 0.415], [0.44, 0.405, 0.345]];
const BRICKS: readonly Rgb[] = [[0.31, 0.215, 0.14], [0.26, 0.135, 0.09], [0.36, 0.27, 0.185], [0.22, 0.14, 0.1], [0.41, 0.33, 0.24], [0.29, 0.17, 0.115]];
const PALE: readonly Rgb[] = [[0.52, 0.51, 0.48], [0.46, 0.44, 0.4], [0.4, 0.37, 0.33], [0.36, 0.33, 0.3]];
const HOUSES: readonly Rgb[] = [[0.44, 0.4, 0.33], [0.19, 0.115, 0.08], [0.3, 0.145, 0.1], [0.48, 0.45, 0.39], [0.23, 0.14, 0.095], [0.37, 0.3, 0.22], [0.33, 0.17, 0.12]];
const GLASSES: readonly Rgb[] = [[0.17, 0.2, 0.22], [0.12, 0.14, 0.15], [0.24, 0.26, 0.27], [0.2, 0.17, 0.13]];

type Front = readonly [address: number, x0: number, x1: number, back: number, roofY: number, floors: number, style: number, tint: Rgb];
/** Measured [V2]. Where two footprints overlap the line between them is shared. Wall colours: the buildings' stone and brick, by kind. */
export const FRONTS: readonly Front[] = [
  [972, -293.5, -280.3, 79.8, 24.8, 5, STYLE.house, [0.5, 0.48, 0.43]],
  [973, -280.3, -272.5, 80, 24.5, 5, STYLE.house, [0.47, 0.42, 0.33]],
  [974, -272.5, -262, 80.9, 21.8, 5, STYLE.house, LIMESTONE],
  [980, -225.8, -209.9, 95.5, 77.1, 25, STYLE.slab, [0.5, 0.47, 0.42]],
  [985, -209.9, -185.7, 72.3, 68.7, 25, STYLE.slab, [0.42, 0.37, 0.31]],
  [988, -185.7, -170.1, 77.2, 48.5, 13, STYLE.stone, [0.47, 0.41, 0.32]],
  [990, -152, -144.1, 80.1, 49.4, 14, STYLE.stone, LIMESTONE],
  [991, -144.1, -136, 80.3, 21.1, 5, STYLE.house, [0.29, 0.145, 0.1]],
  [993, -136, -112.7, 80.5, 72.8, 17, STYLE.stone, [0.48, 0.43, 0.35]],
  [995, -112.7, -89.1, 86.6, 52.4, 17, STYLE.brick, [0.3, 0.175, 0.12]],
  [998, -71.8, -39.9, 88.7, 49.7, 12, STYLE.stone, [0.5, 0.455, 0.37]],
  [1001, -39.9, -17.5, 71.3, 71.9, 23, STYLE.slab, [0.48, 0.44, 0.37]],
  [1009, -17.5, -8.5, 80.8, 27.4, 7, STYLE.house, [0.33, 0.165, 0.115]],
  [1010, 9.8, 40.5, 95.3, 51, 14, STYLE.brick, [0.44, 0.365, 0.27]],
  [1014, 40.5, 48.3, 88, 24.7, 6, STYLE.house, [0.5, 0.465, 0.385]],
  [1016, 48.3, 71.3, 102.4, 52.3, 15, STYLE.brick, [0.42, 0.34, 0.245]],
  [1020, 89.3, 108.2, 77, 51.3, 14, STYLE.stone, [0.51, 0.47, 0.385]],
  [1025, 108.2, 121.3, 97, 38.6, 13, STYLE.slab, [0.5, 0.485, 0.45]],
  [1026, 121.3, 132.2, 80.4, 29.1, 6, STYLE.house, [0.48, 0.44, 0.365]],
  [1027, 132.2, 144.1, 78.9, 29.1, 6, STYLE.house, [0.53, 0.485, 0.4]],
  [1028, 144.1, 152.4, 78.9, 26.1, 6, STYLE.house, [0.46, 0.425, 0.36]],
  [1030, 170.3, 189, 84.7, 51.5, 13, STYLE.stone, [0.48, 0.435, 0.355]],
  [1033, 189, 195.6, 84.9, 22.4, 5, STYLE.house, [0.44, 0.4, 0.34]],
  [1035, 195.6, 233.3, 96.8, 52.5, 15, STYLE.brick, [0.4, 0.31, 0.215]],
  [1040, 251.1, 285.3, 77.2, 72.9, 17, STYLE.stone, [0.5, 0.46, 0.38]],
  [1045, 285.3, 298.6, 70.9, 47.4, 15, STYLE.glass, [0.16, 0.15, 0.14]],
  [1048, 298.6, 312.9, 80.5, 26.1, 5, STYLE.house, [0.31, 0.16, 0.11]],
  [1050, 343.9, 376.6, 90.1, 63.8, 20, STYLE.slab, [0.52, 0.51, 0.475]],
];
/** How wide a bay of each kind of wall is, metres, as ./city-material.ts counts them. */
const BAY: Readonly<Record<number, number>> = { [STYLE.stone]: 3.25, [STYLE.brick]: 3.05, [STYLE.house]: 2.45, [STYLE.slab]: 3.8, [STYLE.glass]: 1.55 };
/** The X of a front's street door, in its middle bay. */
export function doorOf([, x0, x1, , , , style]: Front): number {
  const bays = Math.max(1, Math.floor((x1 - x0) / (BAY[style] ?? 3) + 0.35));
  return x0 + ((Math.floor(bays / 2) + 0.5) * (x1 - x0)) / bays;
}
/** Houses with a roof this far over the street have a doorman, and a canopy from the door to the curb. */
export const CANOPY_OVER = 30;

/** Most fronts stand a little behind the lot line, as the row did before: clear of the site's own edge and the street trees. */
const FRONT_Z = EAST_LINE_Z + 1.9;
const DEEP_FRONTS: Readonly<Record<number, number>> = { 980: 58.4, 985: 55.5 };

type Landmark = readonly [name: string, x: number, z: number, h: number, wide: number, deep: number, style: number, tint: Rgb];
/** Measured places and heights [V12]; plans are estimates, the Carlyle's cut at the line of its street. Two towers on one base stand as three boxes. */
const LANDMARKS: readonly Landmark[] = [
  ['Carlyle', -467, 230, 130, 18, 24, STYLE.brick, [0.42, 0.35, 0.26]],
  ['Beresford', -41, -866, 62, 60, 58, STYLE.brick, [0.4, 0.32, 0.23]],
  ['Beresford tower', -62, -853, 90, 14, 14, STYLE.brick, [0.4, 0.32, 0.23]],
  ['Beresford tower', -19, -853, 90, 14, 14, STYLE.brick, [0.4, 0.32, 0.23]],
  // The Museum of Natural History's block: ranges round courts, the glass cube at its north.
  ['Natural History south', -376, -962, 27, 22, 178, STYLE.house, [0.36, 0.22, 0.17]],
  ['Natural History park front', -300, -878, 26, 130, 22, STYLE.house, [0.44, 0.38, 0.31]],
  ['Roosevelt Memorial', -288, -870, 31, 36, 26, STYLE.stone, LIMESTONE],
  ['Natural History wing', -300, -942, 24, 128, 18, STYLE.house, [0.33, 0.2, 0.155]],
  ['Natural History wing', -300, -1006, 24, 24, 110, STYLE.house, [0.33, 0.2, 0.155]],
  ['Natural History west', -330, -1046, 22, 70, 16, STYLE.house, [0.34, 0.21, 0.16]],
  ['Rose Center', -216, -912, 29, 36, 36, STYLE.glass, [0.3, 0.34, 0.36]],
  ['San Remo', -617, -878, 58, 61, 62, STYLE.brick, [0.45, 0.4, 0.32]],
  ['San Remo tower', -638, -862, 120.5, 14, 16, STYLE.brick, [0.47, 0.42, 0.34]],
  ['San Remo tower', -596, -862, 120.5, 14, 16, STYLE.brick, [0.47, 0.42, 0.34]],
  ['Eldorado', 693, -880, 60, 61, 50, STYLE.brick, [0.42, 0.35, 0.26]],
  ['Eldorado tower', 672, -862, 104, 14, 16, STYLE.brick, [0.42, 0.35, 0.26]],
  ['Eldorado tower', 714, -862, 104, 14, 16, STYLE.brick, [0.42, 0.35, 0.26]],
  ['Dakota', -778, -878, 38, 61, 61, STYLE.house, [0.38, 0.29, 0.19]],
  ['Majestic', -869, -880, 62, 61, 62, STYLE.brick, [0.44, 0.36, 0.25]],
  ['Majestic tower', -888, -860, 109, 16, 18, STYLE.brick, [0.44, 0.36, 0.25]],
  ['Majestic tower', -850, -860, 109, 16, 18, STYLE.brick, [0.44, 0.36, 0.25]],
  ['Century', -1587, -873, 60, 60, 60, STYLE.brick, [0.4, 0.32, 0.23]],
  ['Century tower', -1606, -860, 105, 15, 17, STYLE.brick, [0.4, 0.32, 0.23]],
  ['Century tower', -1568, -860, 105, 15, 17, STYLE.brick, [0.4, 0.32, 0.23]],
  ['15 Central Park West', -1661, -909, 154, 30, 36, STYLE.stone, LIMESTONE],
  ['Trump International', -1742, -856, 171, 34, 26, STYLE.glass, [0.2, 0.16, 0.1]],
  ['Pierre', -1730, 92, 157, 24, 24, STYLE.stone, [0.47, 0.44, 0.38]],
  ['Sherry-Netherland', -1840, 69, 162, 20, 20, STYLE.brick, [0.4, 0.33, 0.24]],
  ['General Motors', -1904, 130, 210, 60, 32, STYLE.slab, [0.56, 0.55, 0.53]],
  ['111 West 57th', -1984, -336, 435, 18, 18, STYLE.glass, [0.26, 0.22, 0.17]],
  ['220 Central Park South', -1912, -667, 290, 26, 22, STYLE.stone, [0.52, 0.49, 0.42]],
  ['One57', -1990, -474, 310, 24, 30, STYLE.glass, [0.13, 0.17, 0.22]],
  ['Time Warner', -1869, -912, 218, 26, 34, STYLE.glass, [0.14, 0.16, 0.18]],
  ['Time Warner', -1869, -960, 218, 26, 34, STYLE.glass, [0.14, 0.16, 0.18]],
  ['Trump Tower', -2089, 76, 203, 36, 32, STYLE.glass, [0.09, 0.08, 0.07]],
  ['Central Park Tower', -1982, -671, 472, 28, 26, STYLE.glass, [0.2, 0.23, 0.26]],
  ['432 Park', -2083, 274, 425, 28, 28, STYLE.slab, [0.55, 0.54, 0.52]],
  ['53 West 53rd', -2313, -212, 320, 22, 30, STYLE.glass, [0.12, 0.13, 0.15]],
  ['Citigroup', -2310, 581, 278, 48, 48, STYLE.slab, [0.52, 0.53, 0.54]],
  ['30 Rockefeller', -2632, -179, 254, 30, 90, STYLE.stone, LIMESTONE],
  ['270 Park', -3126, 1, 281, 60, 80, STYLE.glass, [0.24, 0.2, 0.15]],
  ['One Vanderbilt', -3188, 236, 427, 40, 40, STYLE.glass, [0.22, 0.24, 0.25]],
  ['Bank of America', -3189, -358, 271, 45, 60, STYLE.glass, [0.2, 0.23, 0.25]],
  ['Chrysler', -3187, 543, 289, 28, 28, STYLE.stone, [0.45, 0.45, 0.44]],
  ['Empire State', -3920, -49, 378, 40, 56, STYLE.stone, [0.46, 0.44, 0.4]],
  ['30 Hudson Yards', -4051, -1445, 386, 45, 45, STYLE.glass, [0.18, 0.21, 0.24]],
];

/** The Museum of Natural History's square, where no other house stands: x, z, wide, deep. */
const KEPT: readonly (readonly [number, number, number, number])[] = [[-286, -960, 205, 190]];

/** Dyed canvas: bottle green, navy, burgundy, black. */
const CLOTHS: readonly Rgb[] = [[0.018, 0.055, 0.035], [0.02, 0.028, 0.07], [0.09, 0.016, 0.022], [0.02, 0.02, 0.022]];

/** Heights along an avenue, shortest and tallest, and how many of its houses are post-war. Filler, after each avenue's character. */
interface Row {
  readonly low: number;
  readonly high: number;
  readonly modern: number;
}
const ROWS: readonly Row[] = [
  { low: 24, high: 66, modern: 0.18 }, { low: 15, high: 56, modern: 0.25 }, { low: 42, high: 64, modern: 0.2 }, { low: 15, high: 58, modern: 0.3 },
  { low: 16, high: 105, modern: 0.55 }, { low: 15, high: 90, modern: 0.5 }, { low: 15, high: 100, modern: 0.5 }, { low: 16, high: 105, modern: 0.5 },
];

const pick = <T>(list: readonly T[], r: number, or: T): T => list[Math.min(list.length - 1, Math.floor(r * list.length))] ?? or;

/** Cuts [from, to] into lots between `least` and `most` metres. */
function lots(from: number, to: number, least: number, most: number, random: () => number): [number, number][] {
  const out: [number, number][] = [];
  let at = from;
  while (to - at > most) {
    let next = at + least + (most - least) * random();
    if (to - next < least) next = (at + to) / 2;
    out.push([at, next]);
    at = next;
  }
  out.push([at, to]);
  return out;
}

export interface City {
  readonly houses: readonly House[];
  readonly tanks: readonly Tank[];
}

export function cityPlan(): City {
  const random = seeded(1811);
  const houses: House[] = [];
  const tanks: Tank[] = [];
  const add = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, style: number, tint: Rgb, open: number, host: Host = [(x0 + x1) / 2, z0, y + h]): Host => {
    houses.push({ x0, x1, z0, z1, y, h, style, tint, seed: random(), open, host });
    return host;
  };
  const shade = ([r, g, b]: Rgb): Rgb => {
    const l = 0.86 + 0.28 * random();
    return [r * l, g * l, b * l];
  };
  /** What stands on a roof: the lift's bulkhead, and on older houses over six floors a water tank on its frame. */
  const crown = (host: Host, x0: number, x1: number, z0: number, z1: number, h: number, tint: Rgb, tank: boolean): void => {
    const top = host[2];
    const w = Math.min(x1 - x0, 9) * (0.42 + 0.25 * random());
    const d = Math.min(z1 - z0, 14) * (0.36 + 0.25 * random());
    const x = x0 + 1.5 + (x1 - x0 - w - 3) * random();
    const z = z0 + (z1 - z0 - d) * (0.35 + 0.45 * random());
    add(x, x + w, z, z + d, top, h > 25 ? 3.6 + 2.4 * random() : 2.6, STYLE.plain, [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8], 0, host);
    if (tank && h > 24 && random() < 0.75) tanks.push({ x: x + w / 2 + (w / 2 + 2.6) * (random() < 0.5 ? -1 : 1), y: top + 3.4, z: z + d * random(), r: 1.7 + 0.5 * random(), host });
  };
  const house = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, modern: number, open: number, near: boolean, crowned: boolean, narrow: boolean): void => {
    const r = random();
    const style = narrow ? STYLE.house : r < modern ? (h > 70 && random() < 0.3 ? STYLE.glass : STYLE.slab) : r < modern + 0.24 ? STYLE.stone : STYLE.brick;
    const tint = shade(style === STYLE.house ? pick(HOUSES, random(), LIMESTONE) : style === STYLE.glass ? pick(GLASSES, random(), LIMESTONE) : style === STYLE.slab ? pick(PALE, random(), LIMESTONE) : style === STYLE.stone ? pick(STONES, random(), LIMESTONE) : pick(BRICKS, random(), LIMESTONE));
    const host = add(x0, x1, z0, z1, y, h, style, tint, open);
    if (crowned) crown(host, x0, x1, z0, z1, h, tint, near && style !== STYLE.slab && style !== STYLE.glass);
  };
  const between = (low: number, high: number): number => low + (high - low) * random() ** 1.15;

  // Fifth Avenue's measured row, with a cornice to each house.
  for (const front of FRONTS) {
    const [address, x0, x1, back, roof, , style, tint] = front;
    const y = avenueWalkEastY((x0 + x1) / 2, EAST_LINE_Z);
    const z0 = DEEP_FRONTS[address] ?? FRONT_Z;
    const h = roof - y;
    const corner = (x: number): boolean => STREETS.some((s) => Math.abs(Math.abs(x - s.at) - s.gap / 2) < 1.6);
    const south = corner(x0);
    const north = corner(x1);
    const host = add(x0, x1, z0, back, y, h, style, tint, 3 + (south ? 4 : 0) + (north ? 8 : 0));
    crown(host, x0, x1, z0 + 6, back, h, tint, style === STYLE.stone || style === STYLE.brick);
    // The door under its cloth canopy, and clipped box at the house's foot.
    const door = doorOf(front);
    if (h > CANOPY_OVER) {
      const cloth: Rgb = CLOTHS[Math.floor(random() * CLOTHS.length)] ?? [0.02, 0.05, 0.035];
      add(door - 1.25, door + 1.25, 46.6, z0 + 0.1, y + 2.75, 0.42, STYLE.plain, cloth, 0, host);
      add(door - 0.95, door + 0.95, 46.6, z0 + 0.1, y + 3.17, 0.16, STYLE.plain, cloth, 0, host);
      for (const x of [door - 1.18, door + 1.12]) add(x, x + 0.06, 46.75, 46.81, y, 2.8, STYLE.plain, [0.35, 0.29, 0.14], 0, host);
    }
    for (const [a, b] of [[x0 + 0.5, door - 1.7], [door + 1.7, x1 - 0.5]] as const) {
      if (b - a < 1.6 || random() < 0.15) continue;
      add(a, b, z0 - 0.95, z0 - 0.25, y, 0.62 + 0.3 * random(), STYLE.hedge, [0.045, 0.085, 0.024], 0, host);
    }
    if (style === STYLE.slab || style === STYLE.glass) continue;
    const trim = style === STYLE.stone ? tint : LIMESTONE;
    const lip = (at: number, tall: number, out: number): void => {
      add(x0 - (south ? out : 0), x1 + (north ? out : 0), z0 - out, z0 + 0.6, y + at, tall, STYLE.plain, trim, 0, host);
      if (south) add(x0 - out, x0 + 0.6, z0 + 0.6, back, y + at, tall, STYLE.plain, trim, 0, host);
      if (north) add(x1 - 0.6, x1 + out, z0 + 0.6, back, y + at, tall, STYLE.plain, trim, 0, host);
    };
    const grand = h > 34;
    const [base, cap, rise] = style === STYLE.house ? [3.4, 1.1, 3.9] : [4.4, 1.7, style === STYLE.stone ? 3.55 : 3.2];
    const rows = Math.max(1, Math.floor((h - base - cap) / rise + 0.5));
    const storey = (h - base - cap) / rows;
    lip(h - (grand ? 1.45 : 1), grand ? 0.34 : 0.26, grand ? 0.95 : 0.55);
    lip(h - (grand ? 1.8 : 1.25), 0.36, grand ? 0.62 : 0.36);
    lip(h - (grand ? 2.05 : 1.45), 0.26, grand ? 0.34 : 0.18);
    if (grand) {
      lip(base + 2 * storey - 0.16, 0.32, 0.26);
      lip(base + (rows - 2) * storey - 0.14, 0.28, 0.2);
    } else lip(base - 0.12, 0.26, 0.16);
  }
  const taken = (x: number): boolean => FRONTS.some(([, x0, x1]) => x > x0 - 8 && x < x1 + 8);
  const kept = [...KEPT, ...LANDMARKS.map(([, x, z, , w, d]) => [x, z, w, d] as const)];
  const standing = (x0: number, x1: number, z0: number, z1: number): boolean => kept.some(([x, z, w, d]) => x + w / 2 > x0 && x - w / 2 < x1 && z + d / 2 > z0 && z - d / 2 < z1);

  /** One block of the grid: houses on its two avenues, and along its two streets between them. */
  const block = (x0: number, x1: number, z0: number, z1: number, first: Row, last: Row, away: number, fifth: boolean): void => {
    const near = away < 330;
    const coarse = away > 700;
    const y = (x: number, z: number): number => (z > 0 ? cityY(x, z) : wildY(x, PARK.z0));
    const ends = [[z0, 27 + 14 * random(), first], [z1, -(24 + 10 * random()), last]] as const;
    for (const [at, depth, row] of ends) {
      if (fifth && at === z0 && taken((x0 + x1) / 2)) continue;
      const [a, b] = depth > 0 ? [at, at + depth] : [at + depth, at];
      for (const [p, q] of lots(x0, x1, coarse ? 30 : 14, coarse ? 64 : 36, random)) {
        if (standing(p, q, a, b)) continue;
        const tall = between(row.low, row.high);
        house(p, q, a, b, y((p + q) / 2, (a + b) / 2), q - p < 17 ? Math.min(tall, 48) : tall, row.modern, 3 + (p === x0 ? 4 : 0) + (q === x1 ? 8 : 0), near, near || (!coarse && tall > 40), false);
      }
    }
    const from = z0 + (fifth && taken((x0 + x1) / 2) ? Math.max(30, ...FRONTS.filter(([, a, b]) => b > x0 && a < x1).map(([, , , back]) => back - z0)) : ends[0][1]) + 0.4;
    const to = z1 + ends[1][1] - 0.4;
    if (to - from < 8) return;
    const reach = (x1 - x0) * (coarse ? 0.36 : 0.3);
    for (const south of [true, false]) {
      const [a, b] = south ? [x0, x0 + reach] : [x1 - reach, x1];
      for (const [p, q] of lots(from, to, near ? 6 : coarse ? 45 : 15, near ? 9.5 : coarse ? 92 : 34, random)) {
        if (standing(a, b, p, q)) continue;
        const high = random() < (near ? 0.1 : 0.2);
        const h = high ? between(24, 46) : between(13.5, 20);
        const deep = high ? 0.15 * reach : 0;
        house(south ? a : a - deep, south ? b + deep : b, p, q, y((a + b) / 2, (p + q) / 2), h, 0.2, 12, near, near && (high || random() < 0.4), !high);
      }
    }
  };

  const strips = [{ at: EAST_LINE_Z + 1.9 - 0.001, gap: 0 }, ...AVENUES, { at: RIVER.shore - 14, gap: 24 }];
  const west = [PARK_WEST, { at: -1082, gap: 30 }, { at: -1332, gap: 30 }, { at: -1580, gap: 30 }, { at: -1830, gap: 30 }, { at: -2050, gap: 24 }];
  for (let s = 0; s + 1 < STREETS.length; s += 1) {
    const [a, b] = [STREETS[s], STREETS[s + 1]];
    if (a === undefined || b === undefined) continue;
    const [x0, x1] = [a.at + a.gap / 2, b.at - b.gap / 2];
    const mid = (x0 + x1) / 2;
    const past = Math.max(0, Math.abs(mid) - 260);
    for (let k = 0; k + 1 < strips.length; k += 1) {
      const [p, q] = [strips[k], strips[k + 1]];
      if (p === undefined || q === undefined) continue;
      block(x0, x1, p.at + p.gap / 2, q.at - q.gap / 2, ROWS[k] ?? { low: 15, high: 60, modern: 0.4 }, ROWS[k + 1] ?? { low: 20, high: 100, modern: 0.6 }, Math.hypot(past, Math.max(0, p.at - 60)), k === 0);
    }
    for (let k = 0; k + 1 < west.length; k += 1) {
      const [p, q] = [west[k], west[k + 1]];
      if (p === undefined || q === undefined) continue;
      block(x0, x1, q.at + q.gap / 2, p.at - p.gap / 2, { low: 15, high: 52, modern: 0.25 }, k === 0 ? { low: 40, high: 66, modern: 0.12 } : { low: 15, high: 60, modern: 0.3 }, 950, false);
    }
  }
  // South of the park: Midtown, a few large boxes to a block, highest about its middle.
  for (let x = -1905; x > -4600; x -= 80.4) {
    const lines = [...west.map((w) => w.at).reverse(), -555, -275, 36, 190, 345, 501, 656, 872, 1101, 1330, 1650];
    for (let k = 0; k + 1 < lines.length; k += 1) {
      const [z0, z1] = [(lines[k] ?? 0) + 14, (lines[k + 1] ?? 0) - 14];
      const hill = Math.exp(-(((x + 2700) / 900) ** 2) - ((z0 + 50) / 750) ** 2);
      for (const [p, q] of lots(z0, z1, 60, 130, random)) {
        if (standing(x - 62, x, p, q)) continue;
        const h = 18 + (28 + 190 * hill) * random() ** 1.7;
        const modern = h > 90 ? 0.75 : 0.35;
        house(x - 62, x, p, q, -12, h, modern, 15, false, false, false);
      }
    }
  }
  for (const [, x, z, h, w, d, style, tint] of LANDMARKS) {
    const y = z > 0 ? cityY(x, z) : wildY(Math.max(PARK.x0, x), PARK.z0);
    add(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, h, style, tint, 15);
  }
  houses.sort((a, b) => Math.hypot((a.x0 + a.x1) / 2, a.z0) - Math.hypot((b.x0 + b.x1) / 2, b.z0));
  return { houses, tanks };
}
