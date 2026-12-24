/**
 * The parts that the portraits of Fifth Avenue's houses are put together from (./city-portraits.ts, ./city-portraits-south.ts): a body with its belts and its
 * cornice, a mansard with dormers, a hip, chimneys, a penthouse and the green on a terrace.
 */
import { CUT, DRESSED, FAR_PAIR, GROUND, GROUND_FLOOR, NEAR_PAIR, PARAPET, SIDE, SLAB, STYLE, dim, plain, roofing } from './city-kit.js';
import type { Look, Plot, Rgb } from './city-kit.js';
import type { Front } from './city-front.js';
import { LIMESTONE, collar } from './city-houses.js';

/** `left` and `right` say whether the house's south and north walls stand on a street. */
export type Portrait = (p: Plot, front: Front, left: boolean, right: boolean) => void;

const { front: F, rear: R, few: W, blind: B } = SIDE;
export const METAL: Rgb = [0.3, 0.305, 0.31];
/** Old copper on the mansards near 84th Street, paler than most, and their slate. */
export const MINT: Rgb = [0.27, 0.44, 0.375];
export const IRON: Rgb = [0.03, 0.03, 0.032];
/** Balusters under a rail, or a crest of pierced copper: dark between its uprights. */
export const pierced = (tint: Rgb): Look => ({ style: STYLE.slab, tint, bay: 0.42, storey: 0.66, wide: 0.48, tall: 0.8, cut: SLAB.strips + 0.5 });

interface Walls {
  /** Bays across the front, how they are cut, the blank pier at each corner as a share of a bay, and the share of a bay and a storey that a window takes. */
  readonly bays: number;
  readonly cut?: number;
  readonly pier?: number;
  readonly wide?: number;
  readonly tall?: number;
  /** Floors up to the cornice, if the measured count takes in what stands over it. */
  readonly floors?: number;
  /** Belts, by the level each was read at; every one is laid under the nearest floor. */
  readonly belts?: readonly number[];
  readonly trim?: Rgb;
  readonly cornice?: Rgb;
  /** How far the cornice stands out, metres, 0 for none; and how much wall there is over it. */
  readonly out?: number;
  readonly over?: number;
  /** What its roof is covered with, one of `DECK`, if that was seen. */
  readonly deck?: number;
}

/** A roof's skin, as ./city-walls.ts reads it from a box's seed: tar, old gravel, pavers, tan ballast or a silver coat. */
export const DECK = { tar: 0.2, gravel: 0.5, pavers: 0.7, ballast: 0.88, silver: 0.97 } as const;
const seedOf = (deck: number): number => deck / 7.3;

/** The body of a house from the walk to its cornice; gives how its walls are drawn. */
export function body(p: Plot, [, , , , , counted, style, tint, top]: Front, left: boolean, right: boolean, w: Walls): Look {
  const h = top - p.y;
  const small = style === STYLE.house;
  const foot = small ? GROUND_FLOOR.house : GROUND_FLOOR.tall;
  const storey = (h - foot - (small ? PARAPET.house : PARAPET.tall)) / Math.max(1, (w.floors ?? counted) - 1);
  const pier = w.pier ?? 0;
  const look: Look = { style, tint, bay: p.wide / (w.bays + 2 * pier), storey, wide: w.wide ?? 0.42, tall: w.tall ?? 0.58, cut: (w.cut ?? CUT.even) + pier };
  p.box(0, p.wide, 0, p.deep, p.y, h, look, [F, R, left ? F : W, right ? F : W], GROUND + DRESSED, undefined, w.deck === undefined ? undefined : seedOf(w.deck));
  const trim = w.trim ?? (style === STYLE.brick ? LIMESTONE : tint);
  for (const at of w.belts ?? []) collar(p, p.y + foot + Math.round((at - p.y - foot) / storey) * storey - 0.2, 0.36, 0.27, left, right, trim);
  const out = w.out ?? (small ? 0.55 : 0.95);
  if (out > 0) {
    const at = top - (w.over ?? 0) - 0.36;
    collar(p, at, 0.36, out, left, right, w.cornice ?? trim);
    collar(p, at - 0.34, 0.35, 0.64 * out, left, right, w.cornice ?? trim);
    collar(p, at - 0.66, 0.33, 0.34 * out, left, right, trim);
  }
  return look;
}

/** A dormer in a mansard: a little house with one window, under an arched cap. */
export function dormer(p: Plot, u: number, v: number, y: number, wide: number, tall: number, tint: Rgb, deep = 2.4, cut: number = CUT.even): void {
  const look: Look = { style: STYLE.house, tint, bay: wide, storey: tall, wide: cut === CUT.even ? 0.56 : 0.7, tall: 0.7, cut };
  p.box(u - wide / 2, u + wide / 2, v, v + deep, y, tall, look, [F, B, B, B]);
  // The arch is two steps of slanting sides.
  const half = wide / 2 + 0.16;
  p.box(u - half, u + half, v - 0.14, v + deep, y + tall, 0.17 * wide, plain(tint), [0, 0, 0, 0], 0, [0, 0, 0.26 * half, 0.26 * half]);
  p.box(u - 0.74 * half, u + 0.74 * half, v - 0.14, v + deep, y + tall + 0.17 * wide, 0.1 * wide, plain(tint), [0, 0, 0, 0], 0, [0, 0, 0.4 * half, 0.4 * half]);
}

/** A mansard over the front of a house: steep toward the street and any side on one, upright at the party walls, flat on top behind a ridge. */
export function mansard(p: Plot, u0: number, u1: number, v1: number, y: number, h: number, tint: Rgb, slope: number, left: boolean, right: boolean, v0 = 0.35): void {
  p.box(u0 + (left ? 0.35 : 0), u1 - (right ? 0.35 : 0), v0, v1, y, h, roofing(tint), [0, 0, 0, 0], 0, [slope, 0, left ? slope : 0, right ? slope : 0]);
  p.block(u0 + (left ? slope : 0), u1 - (right ? slope : 0), v0 + slope - 0.12, v0 + slope + 0.3, y + h - 0.12, 0.34, dim(tint, 0.8));
}

/** A low roof with four slopes to a ridge or a point: a box for the two sides toward the museum, and one for the others. */
export function hip(p: Plot, u0: number, u1: number, v0: number, v1: number, y: number, h: number, tint: Rgb, run: number): void {
  const lean = [run, run, run, run] as const;
  for (const pair of [NEAR_PAIR, FAR_PAIR]) p.box(u0, u1, v0, v1, y, h, roofing(tint), [0, 0, 0, 0], pair, lean);
}

/** Chimneys at a party wall. */
export function stacks(p: Plot, u: number, places: readonly number[], y: number, h: number, tint: Rgb): void {
  for (const v of places) p.block(u - 0.45, u + 0.45, v, v + 2.1, y, h, tint);
}

/** A storey over the cornice, with windows on all sides. */
export function penthouse(p: Plot, u0: number, u1: number, v0: number, v1: number, y: number, h: number, look: Look): void {
  p.box(u0, u1, v0, v1, y, h, look, [F, R, F, F]);
}

/** A part of the last floor without windows of note, under a roof of its own. */
export function wing(p: Plot, u0: number, u1: number, v0: number, v1: number, y: number, h: number, tint: Rgb, deck: number): void {
  p.box(u0, u1, v0, v1, y, h, { style: STYLE.slab, tint, bay: 4, storey: 3, wide: 0, tall: 0, cut: 0 }, [B, B, B, B], 0, undefined, seedOf(deck));
}

/** Green along a terrace's edges: low bushes stand on the line, and a broad crown so far in from the house's own edge that it hardly leans over the street. */
export function garden(p: Plot, u0: number, u1: number, v0: number, v1: number, y: number, step: number, low: number, high: number): void {
  const { kit } = p;
  const plant = (u: number, v: number): void => {
    const radius = kit.between(0.32, 0.5) * high;
    const clear = 0.9 * radius;
    p.bush(Math.min(Math.max(u, clear), p.wide - clear), Math.max(v, clear), y, kit.between(low, high), radius);
  };
  for (let u = u0; u <= u1; u += step * kit.between(0.75, 1.25)) plant(u, v0 + kit.between(0, 0.7));
  for (let v = v0 + step; v <= v1; v += step * kit.between(0.8, 1.4)) for (const u of [u0, u1]) plant(u + kit.between(-0.3, 0.3), v);
}

/** A house without a portrait of its own. */
export const plainFront: Portrait = (p, front, left, right) => {
  const look = body(p, front, left, right, { bays: Math.max(2, Math.round(p.wide / 3.2)) });
  p.block(0.3 * p.wide, 0.7 * p.wide, 0.5 * p.deep, 0.75 * p.deep, front[8], Math.max(3, front[4] - front[8]), dim(look.tint, 0.85));
};

interface Mansion {
  readonly bays: number;
  readonly floors: number;
  readonly roof: Rgb;
  /** The mansard's ridge, and how far back it lies. */
  readonly ridge: number;
  readonly slope: number;
  /** Where the dormers stand, as shares of the front, and how wide each is. */
  readonly dormers: readonly number[];
  readonly dormer?: number;
  readonly pier?: number;
  readonly belts?: readonly number[];
  readonly bow?: readonly [from: number, to: number, storeys: number];
  /** What a brick house has of stone: its ground floor, the foot of its bow, its belts, balustrades and cornice. */
  readonly stone?: Rgb;
  /** What its dormers are made of, if not of the wall's own stuff. */
  readonly caps?: Rgb;
  /** The floor with a balcony before it, and what its rail is made of, if not of the wall's own stone. */
  readonly balcony?: number;
  readonly rail?: Rgb;
  /** The level that the roof behind the ridge rises to at the back, its colour, and the places of its skylights. */
  readonly back?: number;
  readonly skin?: Rgb;
  readonly lights?: readonly number[];
}

/** A limestone town house on the avenue: a few floors, a mansard with dormers, a flat or gently rising roof behind it, chimneys at the party wall. */
export const mansion = (o: Mansion): Portrait => (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const stone = o.stone ?? tint;
  const look = body(p, front, left, right, { bays: o.bays, floors: o.floors, wide: 0.44, tall: 0.62, trim: stone, ...(o.pier === undefined ? {} : { pier: o.pier }), belts: o.belts ?? [] });
  const foot = o.stone === undefined ? 0 : GROUND_FLOOR.house;
  if (foot > 0) p.box(0, p.wide, -0.14, 0.3, p.y, foot, { ...look, tint: stone }, [F, B, B, B], GROUND + DRESSED);
  const back = o.back ?? top + 0.6;
  mansard(p, 0, p.wide, back > top + 1 ? 5 : 8, top, o.ridge - top, o.roof, o.slope, left, right);
  if (back > top + 1) p.box(0.2, p.wide - 0.2, 4.6, p.deep - 0.4, top, back - top, plain(o.skin ?? [0.17, 0.158, 0.15]), [0, 0, 0, 0]);
  for (const u of o.dormers) dormer(p, u * p.wide, 0.5, top + 0.15, o.dormer ?? 1.5, 0.5 * (o.ridge - top), o.caps ?? dim(tint, 0.95));
  for (const u of o.lights ?? []) p.block(u - 1.1, u + 1.1, 19.6, 21.6, back, 0.85, [0.42, 0.39, 0.32]);
  if (back <= top + 1) {
    p.block(0.36 * p.wide, 0.36 * p.wide + 3, 12, 16.5, back, 2.7, [0.26, 0.245, 0.225]);
    p.block(0.62 * p.wide, 0.62 * p.wide + 1.6, 18, 20.4, back, 1.3, METAL);
  }
  stacks(p, right ? 0.5 : p.wide - 0.45, [4.4, 15], Math.min(back, o.ridge) - 0.5, roof - Math.min(back, o.ridge) + 0.5, [0.31, 0.25, 0.19]);
  if (o.bow !== undefined) {
    const [a, b, storeys] = o.bow;
    const h = GROUND_FLOOR.house + storeys * look.storey;
    const bay = { ...look, cut: CUT.even, bay: (b - a) / 3, wide: 0.56 };
    const [from, ground] = foot > 0 ? [p.y + foot, 0] : [p.y, GROUND];
    p.box(a, b, -0.55, 0.3, from, p.y + h - from, bay, [F, B, B, B], ground);
    p.box(a + 0.9, b - 0.9, -0.95, -0.5, from, p.y + h - from, { ...bay, bay: (b - a - 1.8) / 2 }, [F, B, B, B], ground);
    p.block(a - 0.15, b + 0.15, -1.05, 0.2, p.y + h, 0.36, stone);
    p.box(a - 0.1, b + 0.1, -1, -0.86, p.y + h + 0.36, 0.8, pierced(stone), [F, B, F, F]);
    if (foot > 0) {
      p.box(a - 0.25, b + 0.25, -1.15, 0.2, p.y, foot, { ...bay, tint: stone }, [F, B, B, B], GROUND + DRESSED);
      p.box(a - 0.25, b + 0.25, -1.15, -1, from, 0.9, pierced(stone), [F, B, F, F]);
    }
  }
  if (o.balcony !== undefined) {
    const y = p.y + GROUND_FLOOR.house + (o.balcony - 1) * look.storey;
    p.block(0.12 * p.wide, 0.88 * p.wide, -0.85, 0.1, y - 0.3, 0.3, look.tint);
    p.box(0.12 * p.wide, 0.88 * p.wide, -0.85, -0.7, y, 0.92, pierced(o.rail ?? look.tint), [F, B, F, F]);
  }
};
