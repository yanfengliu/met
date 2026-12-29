/**
 * How the city's blocks are cut into plots and what stands on them (./city-houses.ts): apartment houses and towers on the avenues, town houses and walk-ups on
 * the side streets, wall to wall, with yards and their trees between the two rows of backs. Filler after each avenue's character; how many houses rise over
 * 30, 60 and 100 m is held to the footprint file's counts (docs/research/surroundings.md [N1]).
 */
import { ALONG, LOT, Plot, dim, lots, pick } from './city-kit.js';
import type { Facing, Kit, Rect, Rgb } from './city-kit.js';
import { LIMESTONE, postwar, prewar, row, tower, townHouse } from './city-houses.js';

/** What stands along one side of an avenue: the shares of its frontage with apartment houses and with towers, the floors of each and of the low houses between. */
export interface Avenue {
  readonly tall: number;
  readonly floors: readonly [number, number];
  readonly modern: number;
  readonly towers: number;
  readonly high: readonly [number, number];
  readonly low: readonly [number, number];
}
/** East of the park, by the avenue on the block's near side. */
export const FIFTH: Avenue = { tall: 0.96, floors: [12, 16], modern: 0.2, towers: 0.03, high: [18, 22], low: [4, 6] };
export const MADISON: Avenue = { tall: 0.5, floors: [8, 15], modern: 0.24, towers: 0.04, high: [20, 32], low: [4, 5] };
export const PARK_AVENUE: Avenue = { tall: 0.96, floors: [12, 17], modern: 0.2, towers: 0.03, high: [19, 24], low: [4, 5] };
export const LEXINGTON: Avenue = { tall: 0.44, floors: [9, 16], modern: 0.35, towers: 0.09, high: [20, 34], low: [4, 6] };
export const THIRD: Avenue = { tall: 0.22, floors: [11, 20], modern: 0.7, towers: 0.4, high: [26, 42], low: [4, 6] };
export const SECOND: Avenue = { tall: 0.2, floors: [11, 20], modern: 0.7, towers: 0.3, high: [25, 40], low: [4, 6] };
export const FIRST: Avenue = { tall: 0.22, floors: [11, 20], modern: 0.7, towers: 0.27, high: [22, 42], low: [4, 6] };
export const YORK: Avenue = { tall: 0.4, floors: [12, 21], modern: 0.65, towers: 0.3, high: [22, 40], low: [5, 6] };
export const PARK_WEST_ROW: Avenue = { tall: 0.97, floors: [13, 18], modern: 0.12, towers: 0, high: [20, 22], low: [5, 6] };
export const WEST_SIDE: Avenue = { tall: 0.42, floors: [10, 17], modern: 0.25, towers: 0.07, high: [20, 34], low: [4, 6] };

export interface Block {
  /** Its four building lines. */
  readonly rect: Rect;
  /** What stands on its avenue toward the park side and toward the river side; null where the front is set out house by house (./city-front.ts). */
  readonly park: Avenue | null;
  readonly river: Avenue;
  /** The share of the side streets' frontage with apartment houses, and whether the rest are walk-ups. */
  readonly side: number;
  readonly walkUps: boolean;
  readonly detail: number;
  /** Where the side streets' rows begin behind a front that is already set out, by X. */
  readonly behind?: (x0: number, x1: number) => number;
  readonly level: (x: number, z: number) => number;
  /** Whether something else already stands on a piece of ground, and the level up to which a house on it may rise. */
  readonly taken: (rect: Rect) => boolean;
  readonly most: (rect: Rect) => number;
  /** Whether filler towers may rise here. */
  readonly towers: boolean;
}

const LOW_STOREY = 3.35;
/** The floors of an apartment house that may rise over its street by `room` metres, its machines and its tank on top; under eight of them it is none. */
const floorsIn = (room: number): number => Math.floor((room - 13) / 3.2);
const FEWEST = 8;

/** One avenue front of a block, from the south street to the north; gives how deep its two corner houses reach. */
function frontage(kit: Kit, block: Block, avenue: Avenue, facing: 'park' | 'river'): readonly [number, number] {
  const [x0, x1, z0, z1] = block.rect;
  const { random } = kit;
  const reach: number[] = [];
  let at = x0;
  while (at < x1 - 0.5) {
    const left = x1 - at;
    const r = random();
    const towers = block.towers ? avenue.towers : 0;
    let kind = r < towers ? 2 : r < towers + avenue.tall ? 1 : 0;
    let wide = kind === 2 ? kit.between(28, 46) : kind === 1 ? [17, 19, 22, 26, 31, 31, 38][Math.floor(random() * 7)] ?? 31 : LOT * (1 + Math.floor(random() * 4));
    if (left - wide < 9) wide = left;
    const most = z1 - z0 - 16;
    const deep = Math.min(most, kind === 2 ? kit.between(28, 40) : kind === 1 ? kit.between(24, 36) : kit.between(19, 25));
    const [a, b] = [at, at + wide];
    at = b;
    reach.push(deep);
    const rect: Rect = facing === 'park' ? [a, b, z0, z0 + deep] : [a, b, z1 - deep, z1];
    if (block.taken(rect)) continue;
    const y = block.level((a + b) / 2, facing === 'park' ? z0 : z1);
    const room = floorsIn(block.most(rect) - y);
    if (room < FEWEST) kind = 0;
    const plot = new Plot(kit, rect, y, facing);
    const [south, north] = [a === x0, b === x1];
    const [least, top] = kind === 2 ? avenue.high : kind === 1 ? avenue.floors : avenue.low;
    const floors = Math.min(Math.max(room, avenue.low[1]), Math.round(least + (top - least) * random() ** 1.1));
    if (kind === 2) tower(plot, floors, south, north, block.detail);
    else if (kind === 1 && random() < avenue.modern) postwar(plot, floors + 2, south, north, block.detail);
    // A narrow lot never carries a very tall house.
    else if (kind === 1) prewar(plot, wide < 20 ? Math.min(floors, 13) : floors, south, north, block.detail);
    else row(plot, deep, 4.4 + (floors - 0.6) * LOW_STOREY, true, block.detail, south, north, ALONG);
  }
  return [reach[0] ?? 0, reach[reach.length - 1] ?? 0];
}

/** One side street's front of a block, between the avenues' corner houses. */
function sideStreet(kit: Kit, block: Block, facing: Facing, from: number, to: number): void {
  const [x0, x1] = block.rect;
  const { random } = kit;
  const { detail } = block;
  const half = (x1 - x0) / 2;
  const place = (a: number, b: number, deep: number): Plot | null => {
    const rect: Rect = facing === 'south' ? [x0, x0 + deep, a, b] : [x1 - deep, x1, a, b];
    if (block.taken(rect)) return null;
    return new Plot(kit, rect, block.level(facing === 'south' ? x0 : x1, (a + b) / 2), facing);
  };
  let at = from;
  while (at < to - 3) {
    const left = to - at;
    const big = left > 15 && random() < block.side;
    let wide = big ? kit.between(15, 32) : detail === 2 ? kit.between(5.4, 7.8) : detail === 1 && !block.walkUps ? kit.between(6, 9.5) : detail === 1 ? LOT * (1 + Math.floor(random() * 4)) : kit.between(24, 48);
    if (left - wide < (detail === 2 ? 4.6 : 7)) wide = left;
    const [a, b] = [at, at + wide];
    at = b;
    const tall = big ? place(a, b, half * kit.between(0.78, 0.9)) : null;
    const room = tall === null ? 0 : floorsIn(block.most(tall.rect) - tall.y);
    if (tall !== null && room >= FEWEST) {
      const plot = tall;
      const floors = Math.min(room, Math.round(kit.between(7, 14)));
      if (random() < 0.72) prewar(plot, floors, false, false, detail);
      else postwar(plot, floors + 1, false, false, detail);
    } else {
      const deep = half * (block.walkUps ? kit.between(0.72, 0.84) : kit.between(0.52, 0.66));
      const plot = place(a, b, detail === 2 ? deep + 6 : deep);
      if (plot === null) continue;
      if (!block.walkUps && detail > 0) townHouse(plot, deep, detail);
      else row(plot, deep, block.walkUps ? kit.between(15.5, 19) : kit.between(13.5, 18), block.walkUps, detail, false, false, 0);
    }
  }
}

/** Trees in the yards between the two rows. */
function yards(kit: Kit, block: Block, from: number, to: number): void {
  const [x0, x1] = block.rect;
  const { random } = kit;
  const mid = (x0 + x1) / 2;
  for (let z = from + 4; z < to - 4; z += kit.between(7, block.detail === 2 ? 13 : 20)) {
    if (random() < 0.25) continue;
    const x = mid + kit.between(-6.5, 6.5);
    kit.bush(x, block.level(x, z) - 0.2, z, kit.between(8, 15), kit.between(2.3, 4.2), kit.between(0.2, 0.7));
  }
}

export function fill(kit: Kit, block: Block): void {
  const [x0, x1, z0, z1] = block.rect;
  const near = block.park === null ? null : frontage(kit, block, block.park, 'park');
  const far = frontage(kit, block, block.river, 'river');
  const mid = (x0 + x1) / 2;
  const behind = (a: number, b: number): number => block.behind?.(a, b) ?? 0;
  const [south, north] = near ?? [behind(x0, mid - 6), behind(mid + 6, x1)];
  sideStreet(kit, block, 'south', z0 + south, z1 - far[0]);
  sideStreet(kit, block, 'north', z0 + north, z1 - far[1]);
  if (block.detail > 0) yards(kit, block, z0 + Math.max(south, north), z1 - Math.max(...far));
}

/**
 * The skyline of Central Park West between the named buildings. By block centre X, the main roof heights over the street in metres, south to north.
 * Rounded from NYC OTI Building Footprints (2026-11-08, docs/research/surroundings.md [U1], [D2]). Low adjoining roofs are grouped, the lots and
 * architecture are approximate. The 63 m row at 86th Street and the lower roofs either side of the San Remo are conspicuous across the park.
 */
const WEST_ROOFS: readonly (readonly [x: number, ...heights: number[]])[] = [
  [-1651, 66], [-1490, 35], [-1410, 47, 51], [-1329, 24, 68], [-1249, 60, 61], [-1168, 60, 34], [-1088, 75, 49], [-1008, 64, 26],
  [-686, 50], [-525, 49, 33], [-445, 36],
  [41, 62, 23], [121, 59, 50], [202, 59, 22], [282, 44, 45], [372, 63], [449, 49, 70], [530, 75, 51], [611, 28, 23, 57],
  [772, 45, 72], [852, 50, 24, 50], [933, 42, 56], [1014, 53], [1091, 50, 18, 51], [1178, 53, 22],
];
const WEST_BRICK: readonly Rgb[] = [LIMESTONE, [0.49, 0.415, 0.31], [0.43, 0.355, 0.26], [0.31, 0.195, 0.13], [0.405, 0.35, 0.31]];

function parkWestFront(kit: Kit, block: Block): boolean {
  const [x0, x1, , z1] = block.rect;
  const rise = WEST_ROOFS.find(([x]) => Math.abs(x - (x0 + x1) / 2) < 2);
  if (rise === undefined) return false;
  const [, ...heights] = rise;
  const wide = (x1 - x0) / heights.length;
  heights.forEach((h, k) => {
    const a = x0 + k * wide;
    const rect: Rect = [a, a + wide, z1 - 27, z1];
    if (block.taken(rect)) return;
    const y = block.level(a + wide / 2, z1);
    const plot = new Plot(kit, rect, y, 'river');
    const tint = dim(pick(WEST_BRICK, kit.random(), LIMESTONE), kit.between(0.9, 1.12));
    const left = k === 0;
    const right = k === heights.length - 1;
    if (h < 30) row(plot, 24, h, true, 0, left, right, ALONG);
    else if (h > 65 || kit.random() < PARK_WEST_ROW.modern) postwar(plot, Math.round((h - 5.5) / 3), left, right, 1, { tint, top: y + h });
    else prewar(plot, Math.round((h - 5.9) / 3.25), left, right, 1, { tint, top: y + h });
  });
  return true;
}

/** The Natural History museum occupies the four blocks from 77th to 81st. Trees line its park frontage and fill the north lawn beyond the Rose Center. */
function naturalHistory(kit: Kit, block: Block): void {
  const [x0, x1, z0, z1] = block.rect;
  const plant = (x: number, z: number): void => {
    const h = kit.between(11, 19);
    kit.bush(x, block.level(x, z), z, h, 0.37 * h, kit.between(0.08, 0.6));
  };
  for (let x = x0; x < x1; x += kit.between(7, 13)) plant(x, z1 - kit.between(3, 9));
  if (x0 > -180) {
    for (let z = z0 + 14; z < z1 - 20; z += kit.between(9, 18)) {
      plant(x0 + kit.between(3, 24), z);
      plant(x1 - kit.between(4, 21), z);
    }
  }
}

/** Blocks too far off to tell their houses apart: a few rows and lumps of the right height. */
export function coarse(kit: Kit, block: Block): void {
  const [x0, x1, z0, z1] = block.rect;
  const { random } = kit;
  const half = (x1 - x0) / 2;
  const avenue = block.river;
  if (avenue === PARK_WEST_ROW && x0 > -400 && x1 < -85) {
    naturalHistory(kit, block);
    return;
  }
  for (const facing of ['park', 'river'] as const) {
    if (facing === 'river' && avenue === PARK_WEST_ROW && parkWestFront(kit, block)) continue;
    const [a, b] = facing === 'park' ? [z0, z0 + 27] : [z1 - 27, z1];
    for (const [p, q] of lots(x0, x1, 26, 62, random)) {
      if (block.taken([p, q, a, b])) continue;
      const plot = new Plot(kit, [p, q, a, b], block.level((p + q) / 2, a), facing);
      const r = random();
      const of = facing === 'park' ? (block.park ?? avenue) : avenue;
      const towers = block.towers ? of.towers : 0;
      const room = floorsIn(block.most(plot.rect) - plot.y);
      if (room < FEWEST) row(plot, 24, kit.between(15, 21), true, 0, p === x0, q === x1, ALONG);
      else if (r < towers) tower(plot, Math.min(room, Math.round(kit.between(...of.high))), p === x0, q === x1, 0);
      else if (r < towers + of.tall) {
        const floors = Math.min(room, Math.round(kit.between(...of.floors)));
        if (random() < of.modern) postwar(plot, floors + 2, p === x0, q === x1, 0);
        else prewar(plot, floors, p === x0, q === x1, 0);
      } else row(plot, 24, kit.between(15, 21), true, 0, p === x0, q === x1, ALONG);
    }
  }
  if (z1 - z0 < 70) return;
  for (const facing of ['south', 'north'] as const) {
    for (const [p, q] of lots(z0 + 27.3, z1 - 27.3, 34, 80, random)) {
      const deep = half * 0.72;
      const rect: Rect = facing === 'south' ? [x0, x0 + deep, p, q] : [x1 - deep, x1, p, q];
      if (block.taken(rect)) continue;
      const plot = new Plot(kit, rect, block.level(x0, (p + q) / 2), facing);
      const room = floorsIn(block.most(rect) - plot.y);
      if (random() < block.side && room >= FEWEST) prewar(plot, Math.min(room, Math.round(kit.between(7, 13))), false, false, 0);
      else row(plot, deep, kit.between(14.5, 19), block.walkUps, 0, false, false, 0);
    }
  }
}
