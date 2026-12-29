/**
 * Fifth Avenue's row opposite the museum, house by house from East 78th to 87th Street, metres in the world frame. Measured (docs/research/surroundings.md
 * [V2]): each front's width, depth, floors and highest roof. The cornices and how each house looks, its stuff, bays, belts, roof and what stands on it, are read
 * from the skylight architects' photograph from the air and from street photographs [A2]; ./city-portraits.ts and its southern half put the houses up.
 */
import { EAST_LINE_Z } from '../model/site/ground.js';
import { GROUND, HEDGE, Plot, SIDE, STYLE, plain } from './city-kit.js';
import type { Host, Kit, Rgb } from './city-kit.js';
import { STREETS, avenueWalkEastY } from './land.js';
import { plainFront } from './city-parts.js';
import { pastTheRow } from './city-past.js';
import { SOUTH } from './city-portraits-south.js';
import { NORTH } from './city-portraits.js';

const LIMESTONE: Rgb = [0.47, 0.43, 0.36];

type Front = readonly [address: number, x0: number, x1: number, back: number, roofY: number, floors: number, style: number, tint: Rgb, cornice: number];
/** Where two footprints overlap the line between them is shared. `cornice` is where the wall on the avenue ends, under a mansard or a penthouse. */
export const FRONTS: readonly Front[] = [
  [972, -293.5, -280.3, 79.8, 24.8, 5, STYLE.house, [0.49, 0.465, 0.41], 20.1],
  [973, -280.3, -272.5, 80, 24.5, 5, STYLE.house, [0.45, 0.405, 0.33], 20.1],
  [974, -272.5, -262, 80.9, 21.8, 5, STYLE.house, [0.42, 0.385, 0.32], 12.4],
  [980, -225.8, -209.9, 95.5, 77.1, 25, STYLE.slab, [0.15, 0.098, 0.083], 73],
  [985, -209.9, -185.7, 72.3, 68.7, 25, STYLE.slab, [0.43, 0.37, 0.29], 68.7],
  [988, -185.7, -170.1, 77.2, 48.5, 13, STYLE.stone, [0.47, 0.425, 0.35], 44.8],
  [990, -152, -144.1, 80.1, 49.4, 14, STYLE.stone, [0.46, 0.42, 0.345], 44.6],
  [991, -144.1, -136, 80.3, 21.1, 5, STYLE.house, [0.2, 0.125, 0.098], 13.7],
  [993, -136, -112.7, 80.5, 72.8, 17, STYLE.stone, [0.48, 0.43, 0.35], 41.9],
  [995, -112.7, -89.1, 86.6, 52.4, 17, STYLE.brick, [0.45, 0.34, 0.225], 45.3],
  [998, -71.8, -39.9, 88.7, 49.7, 12, STYLE.stone, [0.47, 0.435, 0.365], 46.2],
  [1001, -39.9, -17.5, 71.3, 71.9, 23, STYLE.slab, [0.48, 0.435, 0.355], 65.7],
  [1009, -17.5, -8.5, 80.8, 27.4, 7, STYLE.house, [0.29, 0.108, 0.08], 18.7],
  [1010, 9.8, 40.5, 95.3, 51, 14, STYLE.brick, [0.45, 0.37, 0.265], 46],
  [1014, 40.5, 48.3, 88, 24.7, 6, STYLE.house, [0.48, 0.44, 0.36], 18.5],
  [1016, 48.3, 71.3, 102.4, 52.3, 15, STYLE.brick, [0.43, 0.345, 0.25], 46.6],
  [1020, 89.3, 108.2, 77, 51.3, 14, STYLE.stone, [0.48, 0.44, 0.365], 46.65],
  [1025, 108.2, 121.3, 97, 38.6, 13, STYLE.brick, [0.41, 0.315, 0.21], 28.5],
  [1026, 121.3, 132.2, 80.4, 29.1, 6, STYLE.house, [0.47, 0.425, 0.345], 17.2],
  [1027, 132.2, 144.1, 78.9, 29.1, 6, STYLE.house, [0.5, 0.455, 0.37], 17.4],
  [1028, 144.1, 152.4, 78.9, 26.1, 6, STYLE.house, [0.45, 0.405, 0.33], 17.6],
  [1030, 170.3, 189, 84.7, 51.5, 13, STYLE.stone, [0.48, 0.435, 0.355], 46.35],
  [1033, 189, 195.6, 84.9, 22.4, 5, STYLE.house, [0.45, 0.41, 0.34], 17.2],
  [1035, 195.6, 233.3, 96.8, 52.5, 15, STYLE.brick, [0.25, 0.195, 0.155], 48.4],
  // Past the photograph's left edge; these cornices are estimates from the floors under them.
  [1040, 251.1, 285.3, 77.2, 72.9, 17, STYLE.stone, [0.48, 0.44, 0.365], 46.5],
  [1045, 285.3, 298.6, 70.9, 47.4, 15, STYLE.glass, [0.16, 0.15, 0.14], 47.4],
  [1048, 298.6, 312.9, 80.5, 26.1, 5, STYLE.house, [0.31, 0.16, 0.11], 19.7],
  [1050, 343.9, 376.6, 90.1, 63.8, 20, STYLE.slab, [0.52, 0.51, 0.475], 63.8],
];
/** How wide a bay of each kind of wall is where no portrait says so, metres. */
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
/** Fronts that stand back from it: two towers behind their own planting, and 1025, whose house lies behind the mansions and reaches the avenue by a garden. */
const DEEP_FRONTS: Readonly<Record<number, number>> = { 980: 58.4, 985: 55.5, 1025: 80.4 };

/** Dyed canvas: bottle green, navy, burgundy, black. */
const CLOTHS: readonly Rgb[] = [[0.018, 0.055, 0.035], [0.02, 0.028, 0.07], [0.09, 0.016, 0.022], [0.02, 0.02, 0.022]];

/**
 * How far a doorway with its stonework and side lights reaches from the walk's centre line, south and north in metres. Estimates fitted between the ground
 * windows of the portraits. Some take in two bays, as at 1010 where the walk meets a pier. The front of 1025 is its garden porch.
 */
const ENTRIES: Readonly<Record<number, readonly [south: number, north: number]>> = {
  980: [3.85, 2.45], 985: [3.35, 3.35], 988: [1.75, 1.75], 990: [3.1, 1.75], 993: [1.64, 1.64], 995: [3.15, 1.5], 998: [3.2, 1.38],
  1001: [1.56, 1.56], 1010: [2.6, 2.6], 1016: [1.7, 1.7], 1020: [3.6, 3.6], 1025: [5.99, 2.72], 1030: [3.18, 3.18],
  1035: [4.12, 4.12], 1040: [1.73, 1.73], 1045: [2.42, 2.42], 1050: [4.24, 4.24],
};

/** One shallow surround in the same batch as the houses. Its bay gives the door axis from the south jamb, its shares the opening, its storey the leaf. */
function entry(kit: Kit, address: number, door: number, z: number, host: Host): void {
  const [a, b] = ENTRIES[address] ?? [1.6, 1.6];
  const tall = 4.07;
  const stone = plain(address === 1045 ? [0.16, 0.15, 0.14] : LIMESTONE);
  const look = { ...stone, bay: a, storey: 2.28, wide: 2.1 / (a + b), tall: 2.7 / tall };
  // The bay of 980 and the French windows of 1020 stand proud. The strips at 985 and 1001 lie behind their piers.
  const out = address === 980 ? 0.76 : address === 1020 ? 0.38 : 0.22;
  const back = address === 985 ? 1.85 : address === 1001 ? 0.51 : 0.15;
  // Use the address for the finish, leaving the row's random sequence unchanged.
  kit.box([door - a, door + b, z - out, z + back], avenueWalkEastY(door, EAST_LINE_Z), tall, look, GROUND + SIDE.front, host, undefined, ((address * 41) % 97) / 97);
}

/** Puts up the measured row, with its doors' canopies and the hedges at its foot. */
export function frontRow(kit: Kit): void {
  const { random } = kit;
  for (const front of FRONTS) {
    const [address, x0, x1, back, roof, , style] = front;
    const y = avenueWalkEastY((x0 + x1) / 2, EAST_LINE_Z);
    const z0 = DEEP_FRONTS[address] ?? FRONT_Z;
    const corner = (x: number): boolean => STREETS.some((s) => Math.abs(Math.abs(x - s.at) - s.gap / 2) < 1.6);
    const plot = new Plot(kit, [x0, x1, z0, back], y, 'park', roof);
    (NORTH[address] ?? SOUTH[address] ?? plainFront)(plot, front, corner(x0), corner(x1));
    // The door under its cloth canopy, and clipped box at the house's foot.
    const door = doorOf(front);
    const { host } = plot;
    if (roof - y > CANOPY_OVER) {
      entry(kit, address, door, address === 1025 ? z0 - 27.6 : z0, host);
      const cloth = plain(CLOTHS[Math.floor(random() * CLOTHS.length)] ?? LIMESTONE);
      kit.box([door - 1.25, door + 1.25, 46.6, Math.min(z0, 58) + 0.1], y + 2.75, 0.42, cloth, 0, host);
      kit.box([door - 0.95, door + 0.95, 46.6, Math.min(z0, 58) + 0.1], y + 3.17, 0.16, cloth, 0, host);
      for (const x of [door - 1.18, door + 1.12]) kit.box([x, x + 0.06, 46.75, 46.81], y, 2.8, plain([0.35, 0.29, 0.14]), 0, host);
    }
    if (style === STYLE.house && x1 - x0 < 9.5) continue;
    for (const [a, b] of [[x0 + 0.5, door - 1.7], [door + 1.7, x1 - 0.5]] as const) {
      if (b - a > 1.6 && random() > 0.15) kit.box([a, b, FRONT_Z - 0.95, FRONT_Z - 0.25], y, 0.62 + 0.3 * random(), HEDGE, 0, host);
    }
  }
  pastTheRow(kit);
}

/** Whether the measured row has a house at this X. */
export const inRow = (x: number): boolean => FRONTS.some(([, x0, x1]) => x > x0 - 8 && x < x1 + 8);

/** How far behind the avenue's line the measured houses between two places reach, metres. */
export const rowDepth = (from: number, to: number): number => Math.max(26, ...FRONTS.filter(([, a, b]) => b > from && a < to).map(([, , , back]) => back - FRONT_Z)) + 0.4;
export type { Front };
export { FRONT_Z };
