/**
 * Fifth Avenue's row past 78th Street, which no one measured: the Duke mansion in its garden and the apartment houses of the three blocks beyond, as the
 * skylight architects' photograph from the air shows them (docs/research/surroundings.md [A2]). Their order, stuff, bays and what stands on their roofs are
 * read, and their cornices with its solved camera; that camera reads places so far south some 20 m out, so each block's houses share its true length.
 */
import { EAST_LINE_Z } from '../model/site/ground.js';
import { CUT, GROUND, Plot, SIDE, SLAB, STYLE, dim, plain } from './city-kit.js';
import type { Kit, Rect, Rgb } from './city-kit.js';
import { LIMESTONE, prewar } from './city-houses.js';
import { DECK, MINT, body, garden, hip, penthouse, stacks } from './city-parts.js';
import { cityY } from './land.js';

const { front: F, rear: R, blind: B } = SIDE;
const LINE = EAST_LINE_Z + 1.9;
const PALE: Rgb = [0.5, 0.475, 0.425];

/** A house by its plot, the levels of its cornice and of its highest roof, and how it is put up. */
type Past = readonly [x0: number, x1: number, front: number, back: number, top: number, roof: number, raise: (p: Plot, top: number) => void];

const wall = (style: number, tint: Rgb, top: number): Parameters<typeof body>[1] => [0, 0, 0, 0, top, 14, style, tint, top];

/** Low and white behind its hedge, under a flat verdigris roof. */
const duke = (p: Plot): void => {
  const white: Rgb = [0.52, 0.485, 0.42];
  body(p, [0, 0, 0, 0, 17.6, 3, STYLE.house, white, 13.6], true, true, { bays: 7, wide: 0.36, tall: 0.66, belts: [5], over: 0.9, out: 0.7 });
  hip(p, 1.2, p.wide - 1.2, 1.2, p.deep - 1.2, 12.8, 4.8, [0.17, 0.29, 0.25], 6);
  stacks(p, 2.4, [6, 17], 13, 6, white);
  for (let u = 0.6; u < p.wide; u += 2.6) p.bush(u, -2.6, p.y, p.kit.between(3, 6), p.kit.between(1, 1.7));
};

/** The corner of 78th Street: narrow and brown, a long wall of small windows on the street, a glass rail round its roof. */
const brown = (p: Plot, top: number): void => {
  body(p, wall(STYLE.brick, [0.19, 0.145, 0.12], top), false, true, { bays: 4, wide: 0.4, tall: 0.5, belts: [8, 11], out: 0.5, over: 0.6, deck: DECK.pavers });
  p.block(p.wide - 1.5, p.wide - 0.5, 1, 27, top, 1.5, [0.4, 0.42, 0.43]);
  p.block(1.6, 6, 8, 15, top, 4.4, [0.17, 0.12, 0.095]);
  p.raisedTank(4, 20.5, top, 1.7, 1.9, [0.17, 0.12, 0.095]);
};

/** Tan brick in tiers. */
const tan = (p: Plot, top: number): void => {
  const look = body(p, wall(STYLE.brick, [0.42, 0.33, 0.23], top), false, false, { bays: 7, cut: CUT.mixed, wide: 0.44, belts: [8, 11, 36] });
  penthouse(p, 1.6, p.wide - 0.4, 2.6, 21, top, 4.3, look);
  penthouse(p, 4, p.wide - 2.4, 5.2, 18, top + 4.3, 4.3, look);
  p.block(6, 11, 8, 14, top + 8.6, 4, [0.36, 0.29, 0.21]);
  garden(p, 0.8, p.wide - 0.8, 0.8, 3, top, 3, 0.8, 1.8);
};

/** The broad limestone house at 77th Street: a row of pillars before the middle windows under its last floors, two tiers over the cornice. */
const broad = (p: Plot, top: number): void => {
  const look = body(p, wall(STYLE.stone, LIMESTONE, top), true, false, { bays: 12, wide: 0.4, tall: 0.58, belts: [8, 11.5, 33, 40.4], out: 1.1 });
  const mid = p.wide / 2;
  p.box(mid - 6, mid + 6, -0.45, 0.2, 33.4, 6.6, { ...look, tint: dim(LIMESTONE, 0.92), bay: 2.4, storey: 6.6, wide: 0.58, tall: 0.84, cut: CUT.even }, [F, B, B, B]);
  p.block(mid - 6.6, mid + 6.6, -1, 0.1, 33, 0.45, LIMESTONE);
  penthouse(p, 3, p.wide - 1, 2.8, 24, top, 4.6, look);
  penthouse(p, 8, p.wide - 6, 6, 20, top + 4.6, 4.4, look);
  p.block(14, 20, 9, 16, top + 9, 4.2, dim(LIMESTONE, 0.85));
  p.tank(25, 21.8, top + 4.5, 2.1);
};

/** Dark purple brick at the corner of 77th Street, pale ledges across its front, a green rail and a black tank house on its roof. */
const purple = (p: Plot, top: number): void => {
  const look = body(p, wall(STYLE.brick, [0.12, 0.084, 0.084], top), false, true, { bays: 5, wide: 0.42, belts: [], trim: [0.3, 0.27, 0.25], cornice: dim(MINT, 0.5), out: 0.7, over: 0.4, deck: DECK.tar });
  for (const k of [3, 6, 9, 11]) p.block(0.6, p.wide - 0.6, -0.8, 0.1, p.y + 4.4 + (k - 1) * look.storey, 0.42, [0.42, 0.39, 0.37]);
  p.block(3, 9.6, 8, 17, top, 6.6, [0.045, 0.05, 0.055]);
  p.block(p.wide - 5, p.wide - 1, 16, 24, top, 3.2, [0.2, 0.19, 0.19]);
};

/** Cream, its wall drawn up to a round gable in the middle. */
const gabled = (p: Plot, top: number): void => {
  const look = body(p, wall(STYLE.stone, [0.48, 0.42, 0.33], top), false, false, { bays: 4, wide: 0.42, tall: 0.6, belts: [8, 11, 36], out: 0.7 });
  p.box(p.wide / 2 - 4, p.wide / 2 + 4, 0, 1.4, top, 3.4, plain(look.tint), [0, 0, 0, 0], 0, [0, 0, 2.2, 2.2]);
  penthouse(p, 1, p.wide - 1, 5, 22, top, 3.4, look);
  penthouse(p, 3, p.wide - 3, 8, 19, top + 3.4, 3.4, look);
};

/** White limestone, three windows wide, a pale blue skylight on it. */
const white = (p: Plot, top: number): void => {
  body(p, wall(STYLE.stone, PALE, top), false, false, { bays: 3, wide: 0.4, tall: 0.58, belts: [8, 11], out: 0.6 });
  p.box(1, p.wide - 1, 3, 12, top, 2.6, plain([0.26, 0.42, 0.5]), [0, 0, 0, 0], 0, [1.6, 1, 1, 1]);
};

/** A low white house of five floors, the last one a dark band of glass behind a rail. */
const low = (p: Plot, top: number): void => {
  const look = body(p, [0, 0, 0, 0, top, 5, STYLE.house, PALE, top - 3.6], false, false, { bays: 6, floors: 5, wide: 0.42, tall: 0.6, belts: [8], out: 0.7 });
  p.box(0.6, p.wide - 0.6, 2, p.deep - 4, top - 3.6, 3.6, { ...look, style: STYLE.slab, storey: 3.2, bay: 4, wide: 0.92, tall: 0.62, cut: SLAB.ribbon }, [F, R, F, F]);
  p.block(4, 7, 12, 17, top, 2.6, [0.3, 0.3, 0.3]);
};

/** Slender and pale, its blind grey wall standing over the low house. */
const slender = (p: Plot, top: number): void => {
  body(p, wall(STYLE.stone, [0.47, 0.46, 0.41], top), true, false, { bays: 2, cut: CUT.paired, wide: 0.6, tall: 0.6, belts: [8], out: 0.5 });
  p.box(p.wide - 0.3, p.wide + 0.04, 0.7, p.deep, p.y, top - p.y - 0.6, { style: STYLE.slab, tint: [0.23, 0.2, 0.18], bay: 4, storey: 3, wide: 0, tall: 0, cut: 0 }, [B, B, B, B]);
  penthouse(p, 0.8, p.wide - 0.8, 4, 14, top, 3.4, { style: STYLE.glass, tint: [0.2, 0.27, 0.28], bay: 1.6, storey: 3.4, wide: 0.9, tall: 0.8, cut: 0 });
};

/** Cream to the avenue with dark balconies, brown brick to 76th Street with a few small windows in it. */
const railed = (p: Plot, top: number): void => {
  const look = body(p, wall(STYLE.brick, [0.44, 0.36, 0.26], top), false, false, { bays: 8, wide: 0.46, tall: 0.56, belts: [8, 36.6], out: 0.7 });
  p.box(p.wide - 0.3, p.wide + 0.05, 0.7, p.deep, p.y, top - p.y - 0.6, { ...look, style: STYLE.slab, tint: [0.22, 0.155, 0.115], bay: 4.4, wide: 0.2, tall: 0.36, cut: SLAB.picture }, [B, B, B, F], GROUND);
  for (let k = 2; k < 12; k += 1) p.block(0.36 * p.wide, 0.62 * p.wide, -1.1, 0.1, p.y + 4.4 + k * look.storey, 1, [0.055, 0.05, 0.05]);
  p.block(8, 15, 9, 16, top, 5, dim(look.tint, 0.8));
  p.raisedTank(19, 14, top, 1.7, 2.1, dim(look.tint, 0.8));
};

const plainHouse = (p: Plot, top: number): void => { prewar(p, 12, true, false, 2, { tint: LIMESTONE, top }); };

const HOUSES: readonly Past[] = [
  [-315, -294.6, 57, 77.6, 13.6, 17.6, duke],
  [-342.4, -333.4, LINE, 82, 44, 48.4, brown],
  [-360.4, -342.4, LINE, 80, 39.4, 48, tan],
  [-395.6, -360.4, LINE, 84, 43.7, 52.7, broad],
  [-428, -413.8, LINE, 82, 44, 50.6, purple],
  [-442.5, -428, LINE, 82, 43.2, 50, gabled],
  [-451.6, -442.5, LINE, 80, 40.8, 43.4, white],
  [-468.1, -451.6, LINE, 80, 21.5, 21.5, low],
  [-476, -468.1, LINE, 81, 44, 47.4, slender],
  [-520, -494.2, LINE, 82, 40.5, 45.5, railed],
  [-556.4, -520, LINE, 82, 48, 48, plainHouse],
];
/** The ground these take up. */
export const PAST: readonly Rect[] = HOUSES.map(([x0, x1, , back]) => [x0, x1, 52, back]);

export function pastTheRow(kit: Kit): void {
  for (const [x0, x1, front, back, top, roof, raise] of HOUSES) raise(new Plot(kit, [x0, x1, front, back], cityY((x0 + x1) / 2, front), 'park', roof), top);
}
