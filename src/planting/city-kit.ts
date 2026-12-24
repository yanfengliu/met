/**
 * What the city's houses are put together from: boxes, whose tops may stand in from their feet, and the round water tanks on the roofs. A house is a few of
 * them, all with one `host`, so that it sinks as one (./city-sun.ts). ./city.ts draws them, ./city-walls.ts paints them, ./city-plan.ts sets them out.
 */
import type { FarTree } from './crowns-far.js';
import { STREET_PLANE } from './far-lumps.js';
import { SHRUB } from './park-kinds.js';
import { streetTone } from './park-tones.js';

/**
 * How a box is painted. The first five have windows: limestone and brick apartment houses, town houses, post-war slabs and curtain walls. `plain` is a
 * cornice, a bulkhead or a chimney, `hedge` clipped green, `roofing` a mansard's copper, slate or tile, `row` several town houses in one box. The last two are
 * round: a wooden tank on its legs and a steel drum.
 */
export const STYLE = { stone: 0, brick: 1, house: 2, slab: 3, glass: 4, plain: 5, hedge: 6, roofing: 7, row: 8, tub: 9, drum: 10 } as const;

/** What is on a wall: nothing, a dressed front, the windows of a rear in common brick, or a few small ones over the next roof. */
export const SIDE = { blind: 0, front: 1, rear: 2, few: 3 } as const;
/** One number for a box's four walls, by the way each faces. */
export const sides = (park: number, river: number, south: number, north: number): number => park + 4 * river + 16 * south + 64 * north;
/** Added to `sides`: the box stands on the ground and has a ground floor; and a row's houses follow each other along the avenue, not along the street. */
export const GROUND = 256;
export const ALONG = 512;
/** Added to `sides`: only the two walls toward the park and the south, or toward the river and the north, are drawn. A low hip takes one box of each. */
export const NEAR_PAIR = 1024;
export const FAR_PAIR = 2048;
/** Added to `sides`: the house's belts and cornice are boxes of their own, so none are painted on it. */
export const DRESSED = 4096;

/** How a dressed front's windows stand in their bays: all alike, in pairs, wide and narrow by the column, broad in the end bays, one broad triple. */
export const CUT = { even: 0, paired: 1, mixed: 2, corners: 3, triple: 4 } as const;
/** A dressed front of which the named columns, counted in from either end, are narrow: baths and closets among the rooms. */
export const narrow = (...columns: readonly number[]): number => columns.reduce((sum, k) => sum + 2 ** k, 8);
/** And how a slab's do: picture windows, ribbons, stacks of balconies, dark strips between piers (with half added, of pale panels between the panes). */
export const SLAB = { picture: 0, ribbon: 1, balcony: 2, strips: 3 } as const;

/** The width of one house in a row, metres: a walk-up's lot of 25 feet. */
export const LOT = 7.6;
/** A ground floor's height, and what stands over the last floor's windows, for tall houses and for town houses, metres. */
export const GROUND_FLOOR = { tall: 4.5, house: 3.7 } as const;
export const PARAPET = { tall: 1.4, house: 1 } as const;

export type Rgb = readonly [number, number, number];
/** The house a box belongs to: its middle by X, its front by Z, its roof by Y. */
export type Host = readonly [x: number, front: number, roof: number];
export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
/** How far the top stands in from the foot, metres, on the sides toward −X, +X, −Z and +Z. */
export type Lean = readonly [south: number, north: number, park: number, river: number];
const UPRIGHT: Lean = [0, 0, 0, 0];

/** How a house's walls are drawn: a bay's width, a storey's height, and the shares of them that a window takes. */
export interface Look {
  readonly style: number;
  /** The wall's reflectance. */
  readonly tint: Rgb;
  readonly bay: number;
  readonly storey: number;
  readonly wide: number;
  readonly tall: number;
  /** One of `CUT`, or of `SLAB`; a dressed front's blank corner piers, as a share of a bay under 1, are added to it. */
  readonly cut: number;
}

export interface House {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  /** The level it stands on, and its height over that. */
  readonly y: number;
  readonly h: number;
  readonly look: Look;
  readonly seed: number;
  /** `sides`: 0 for what has no window. */
  readonly open: number;
  readonly host: Host;
  readonly lean: Lean;
}

export interface Tank {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
  readonly h: number;
  readonly style: number;
  readonly tint: Rgb;
  readonly host: Host;
}

export const pick = <T>(list: readonly T[], r: number, or: T): T => list[Math.min(list.length - 1, Math.floor(r * list.length))] ?? or;
export const dim = ([r, g, b]: Rgb, l: number): Rgb => [r * l, g * l, b * l];

const PLAIN = { style: STYLE.plain, bay: 3, storey: 3, wide: 0, tall: 0, cut: 0 } as const;
export const plain = (tint: Rgb): Look => ({ ...PLAIN, tint });
/** A mansard's skin: verdigris, slate or tile by its colour (./city-walls.ts). */
export const roofing = (tint: Rgb): Look => ({ ...PLAIN, style: STYLE.roofing, tint });
export const HEDGE: Look = { ...PLAIN, style: STYLE.hedge, tint: [0.045, 0.085, 0.024] };
export const COPPER: Rgb = [0.215, 0.37, 0.305];
export const SLATE: Rgb = [0.135, 0.135, 0.145];

/** Cuts [from, to] into lots between `least` and `most` metres. */
export function lots(from: number, to: number, least: number, most: number, random: () => number): [number, number][] {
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

/** Everything the plan has set out so far. */
export class Kit {
  readonly houses: House[] = [];
  readonly tanks: Tank[] = [];
  /** Trees and bushes that stand on the city's own ground and terraces, drawn as the park's far trees are (./far-trees.ts). */
  readonly green: FarTree[] = [];

  constructor(readonly random: () => number) {}

  /** A random number between two. */
  between(low: number, high: number): number {
    return low + (high - low) * this.random();
  }

  box([x0, x1, z0, z1]: Rect, y: number, h: number, look: Look, open: number, host: Host, lean: Lean = UPRIGHT, seed = this.random()): void {
    this.houses.push({ x0, x1, z0, z1, y, h, look, seed, open, host, lean });
  }

  tank(x: number, y: number, z: number, r: number, host: Host, tint: Rgb = [0.2, 0.135, 0.085], h = r * 3.3, style: number = STYLE.tub): void {
    this.tanks.push({ x, y, z, r, h, style, tint, host });
  }

  /** Adds all that another kit has set out. */
  take({ houses, tanks, green }: Kit): void {
    this.houses.push(...houses);
    this.tanks.push(...tanks);
    this.green.push(...green);
  }

  /** A bush, or from five metres up a young street tree; `light` 0 to 1 for a dark or a pale one. */
  bush(x: number, y: number, z: number, height: number, radius: number, light = 0.5): void {
    const [turn, hue] = [this.random(), this.random()];
    this.green.push({ x, y, z, height, radius, from: 0, kind: height < 5 ? SHRUB : STREET_PLANE, turn, own: (turn * 7.31) % 1, tone: streetTone(hue, light) });
  }
}

/** Which way a plot's street front looks. */
export type Facing = 'park' | 'river' | 'south' | 'north';

/**
 * A plot in its own terms: `u` runs along its street front from 0 to `wide`, always toward +X or +Z, and `v` from the front back to `deep`. The four walls are
 * named in the order front, rear, the one at u = 0, the one at u = wide.
 */
export class Plot {
  readonly wide: number;
  readonly deep: number;
  host: Host;

  constructor(readonly kit: Kit, readonly rect: Rect, readonly y: number, readonly facing: Facing, roof = y) {
    const [x0, x1, z0, z1] = rect;
    const across = facing === 'park' || facing === 'river';
    [this.wide, this.deep] = across ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
    this.host = [(x0 + x1) / 2, z0, roof];
  }

  /** Says how high the house stands, before its boxes are set. */
  roof(level: number): void {
    this.host = [this.host[0], this.host[1], level];
  }

  /** The place at (u, v). */
  at(u: number, v: number): readonly [x: number, z: number] {
    const [x0, x1, z0, z1] = this.rect;
    if (this.facing === 'park') return [x0 + u, z0 + v];
    if (this.facing === 'river') return [x0 + u, z1 - v];
    if (this.facing === 'south') return [x0 + v, z0 + u];
    return [x1 - v, z0 + u];
  }

  private turned<T>([front, rear, left, right]: readonly [T, T, T, T]): readonly [park: T, river: T, south: T, north: T] {
    if (this.facing === 'park') return [front, rear, left, right];
    if (this.facing === 'river') return [rear, front, left, right];
    if (this.facing === 'south') return [left, right, front, rear];
    return [left, right, rear, front];
  }

  /** A box over u0..u1 and v0..v1; `walls` and `lean` in the plot's own order. */
  box(u0: number, u1: number, v0: number, v1: number, y: number, h: number, look: Look, walls: readonly [number, number, number, number], extra = 0, lean?: readonly [number, number, number, number], seed?: number): void {
    const [ax, az] = this.at(u0, v0);
    const [bx, bz] = this.at(u1, v1);
    const rect: Rect = [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)];
    const open = sides(...this.turned(walls)) + extra;
    if (lean === undefined) this.kit.box(rect, y, h, look, open, this.host, undefined, seed);
    else {
      const [park, river, south, north] = this.turned(lean);
      this.kit.box(rect, y, h, look, open, this.host, [south, north, park, river], seed);
    }
  }

  /** What has no window: a cornice, a bulkhead, a chimney. */
  block(u0: number, u1: number, v0: number, v1: number, y: number, h: number, tint: Rgb): void {
    this.box(u0, u1, v0, v1, y, h, plain(tint), [0, 0, 0, 0]);
  }

  tank(u: number, v: number, y: number, r: number, tint?: Rgb, h?: number, style?: number): void {
    const [x, z] = this.at(u, v);
    this.kit.tank(x, y, z, r, this.host, tint, h, style);
  }

  /** A wooden tank on a brick base of its own, `high` over the roof at `y`. */
  raisedTank(u: number, v: number, y: number, high: number, r: number, tint: Rgb): void {
    this.box(u - 0.8 * r, u + 0.8 * r, v - 0.8 * r, v + 0.8 * r, y, high, plain(tint), [0, 0, 0, 0], 0, undefined, 0.5);
    this.tank(u, v, y + high - 0.1, r);
  }

  bush(u: number, v: number, y: number, height: number, radius: number): void {
    const [x, z] = this.at(u, v);
    this.kit.bush(x, y, z, height, radius, this.kit.between(0.3, 0.8));
  }
}
