/**
 * The houses of Fifth Avenue's row from 82nd Street up, each put up after its own photographs (docs/research/surroundings.md [A2]) on its measured plot
 * (./city-front.ts): the buff apartment houses round 82nd and 83rd, the three limestone mansions under mansards near 84th, the pale house with its tank's
 * tower at 84th. Bays, floors, belts, roofs and what stands on them are read, most of them with the solved camera of the photograph from the air; what no
 * picture shows is an estimate in proportion to the measured front.
 */
import { COPPER, CUT, DRESSED, GROUND, Plot, SIDE, SLAB, SLATE, STYLE, dim, narrow, plain, roofing } from './city-kit.js';
import type { Look, Rgb } from './city-kit.js';
import { LIMESTONE, collar } from './city-houses.js';
import { DECK, IRON, MINT, body, dormer, garden, hip, mansion, penthouse, pierced, stacks, wing } from './city-parts.js';
import type { Portrait } from './city-parts.js';

const { front: F, rear: R, few: W, blind: B } = SIDE;
const TILE: Rgb = [0.36, 0.125, 0.07];
const WHITE: Rgb = [0.5, 0.49, 0.46];
const PALE: Rgb = [0.34, 0.33, 0.31];
const glazed = (tint: Rgb, storey: number): Look => ({ style: STYLE.glass, tint, bay: 1.5, storey, wide: 0.92, tall: 0.86, cut: 0 });

/** Old copper on hips, ridges and crests, and the deck of a roof that is covered with it. */
const PATINA: Rgb = [0.135, 0.205, 0.19];
const COPPER_DECK: Rgb = [0.05, 0.085, 0.095];

/**
 * The Duke–Semans house at 82nd Street, right opposite the steps, after eleven photographs from the street (docs/research/exterior-images.md #76): limestone
 * with brick in strips and panels between the windows of three floors, a bow on the avenue and one on the street, and over a balustrade red tile between
 * copper hips, a steep pavilion at either end of a lower roof, with arched dormers.
 */
const at1009: Portrait = (p, front, left) => {
  const [roof, top] = [front[4], front[8]];
  const storey = (top - p.y - 4.7) / 4;
  const [base, belt] = [p.y + 3.7, p.y + 3.7 + 3 * storey];
  const street = new Plot(p.kit, p.rect, p.y, 'north', roof);
  const none = [0, 0, 0, 0] as const;
  const brick: Look = { style: STYLE.house, tint: front[7], bay: 3.5, storey, wide: 0.36, tall: 0.62, cut: narrow(2) + 0.35 };
  const stone: Look = { ...brick, tint: LIMESTONE };
  const one = (wide: number, share: number): Look => ({ ...stone, bay: wide, wide: share, cut: CUT.even });
  p.box(0, p.wide, 0, p.deep, p.y, top - p.y, brick, [F, R, left ? F : W, F], GROUND + DRESSED);
  // The ground floor and the last are stone all round, and so are the corners and whatever is not brick between them.
  p.box(0, p.wide + 0.12, -0.12, p.deep, p.y, 3.7, { ...stone, storey: 3.4 }, [F, B, B, F]);
  p.box(0, p.wide + 0.1, -0.1, p.deep, belt, top - 0.75 - belt, stone, [F, B, B, F]);
  p.block(p.wide - 0.8, p.wide + 0.14, -0.14, 0.85, base, belt - base, LIMESTONE);
  p.block(0.8, 7.5, -0.1, 0.3, base, belt - base, LIMESTONE);
  street.block(p.deep - 0.9, p.deep, -0.14, 0.2, base, belt - base, LIMESTONE);
  for (const y of [base + storey - 0.75, belt - 0.9]) collar(p, y, 0.28, 0.07, false, true, LIMESTONE);
  // Four windows on the street in frames of their own, those of the first floor under pediments and behind a balcony.
  for (const c of [3.19, 6.94, 21.96, 25.71]) {
    street.box(c - 1.1, c + 1.1, -0.14, 0.2, base, belt - base, one(2.2, 0.54), [F, B, B, B]);
    street.box(c - 1.3, c + 1.3, -0.45, 0.1, base + storey - 0.35, 0.62, plain(LIMESTONE), none, 0, [0, 0, 1.25, 1.25]);
  }
  for (const [a, b] of [[0.9, 8.6], [20.4, 28.4]] as const) {
    street.block(a, b, -1, 0.1, base - 0.45, 0.34, LIMESTONE);
    street.box(a, b, -1, -0.8, base - 0.12, 0.95, pierced(LIMESTONE), [F, B, F, F]);
  }
  // The bows, round ones as three flat sides: windows on each, a balcony at the foot, a ledge, a balustrade under the last floor; the street's has the door.
  for (const [a, b] of [[1.24, 2.5], [5.75, 7]] as const) p.box(a, b, -0.6, 0.3, p.y, belt - p.y, one(1.26, 0.52), [F, B, B, B]);
  p.box(2.4, 5.85, -1.05, 0.3, p.y, belt - p.y, one(3.45, 0.52), [F, B, B, B]);
  p.block(1, 7.2, -1.3, 0.1, base - 0.42, 0.32, LIMESTONE);
  p.block(1.1, 7.1, -1.2, 0.1, base + storey - 0.2, 0.28, LIMESTONE);
  for (const y of [base - 0.1, belt + 0.1]) p.box(1, 7.2, -1.25, 0.1, y, 0.95, pierced(LIMESTONE), [F, B, F, F]);
  street.box(11.3, 17.6, -0.55, 0.2, p.y, belt - p.y, one(1.05, 0.55), [F, B, B, B], GROUND);
  street.box(12.4, 16.5, -1.1, 0.2, p.y, belt - p.y, one(1.37, 0.56), [F, B, B, B], GROUND);
  street.block(11.2, 17.7, -1.2, 0.1, base - 0.42, 0.32, LIMESTONE);
  street.box(12.2, 16.7, -1.3, 0.1, belt + 0.1, 0.95, pierced(LIMESTONE), [F, B, F, F]);
  street.block(12, 16.9, -2.8, -1, p.y + 3.1, 0.28, IRON);
  collar(p, belt - 0.2, 0.36, 0.3, false, true, LIMESTONE);
  collar(p, top - 0.42, 0.42, 0.75, false, true, LIMESTONE);
  collar(p, top - 0.74, 0.34, 0.45, false, true, LIMESTONE);
  p.box(0, p.wide + 0.5, -0.5, -0.3, top, 0.95, pierced(LIMESTONE), [F, B, B, B]);
  street.box(-0.5, p.deep, -0.5, -0.3, top, 0.95, pierced(LIMESTONE), [F, B, B, B]);
  for (const u of [-0.55, 8.4, 19.9, p.deep - 0.7]) street.block(u, u + 0.7, -0.55, -0.1, top, 1.05, LIMESTONE);
  // The pavilions: copper, with a sheet of tile laid on each slope that shows, a rolled ridge, a crest and its spikes.
  const tiled = roofing(dim(TILE, 0.8));
  for (const v of [0.45, 20.25]) {
    p.box(0.8, p.wide - 1.05, v, v + 8.45, top, 3.9, roofing(PATINA), none, 0, [1.35, 1.1, 0.9, 0.95]);
    if (v < 1) p.box(1.4, p.wide - 1.65, v - 0.07, v + 5, top, 3.86, roofing(TILE), none, 0, [1.35, 0, 0.9, 0.95]);
    p.box(4, p.wide - 0.98, v + 0.65, v + 7.8, top, 3.86, tiled, none, 0, [1.35, 1.1, 0, 0.95]);
    p.block(1.5, p.wide - 1.8, v + 1.1, v + 7.6, top + 3.8, 0.42, PATINA);
    p.box(1.7, p.wide - 2, v + 1.3, v + 7.4, top + 4.22, 0.6, pierced(PATINA), [F, F, F, F]);
    for (const [u, w] of [[p.wide - 2.05, 1.35], [p.wide - 2.05, 7.35], [1.75, 1.35]] as const) p.block(u - 0.04, u + 0.04, v + w - 0.04, v + w + 0.04, top + 4.8, 1.6, dim(PATINA, 0.5));
  }
  p.box(0.5, p.wide - 1.05, 8.6, 20.6, top, 2.6, tiled, none, 0, [0, 0, 0.9, 1.1]);
  p.block(1.3, p.wide - 2.05, 8.4, 20.8, top + 2.5, 0.28, PATINA);
  p.box(1.5, p.wide - 2.3, 8.6, 20.6, top + 2.76, 0.9, roofing(COPPER_DECK), none, 0, [0, 0, 1.2, 1.2]);
  street.box(8.4, 20.8, 2.1, 2.2, top + 2.78, 0.45, pierced(PATINA), [F, B, B, B]);
  for (const u of [2.8, 5.95]) dormer(p, u, 0.42, top + 0.3, 1.8, 1.85, LIMESTONE, 3);
  for (const u of [4.4, 8.3, 11.6, 17.2, 20.8, 24.7]) dormer(street, u, 0.6, top + 0.3, 1.8, 1.85, LIMESTONE, 3);
  // The lift's house and a chimney at the party wall.
  p.block(1.8, 4.4, 13, 15.6, top + 2.7, roof + 0.6 - top - 2.7, [0.4, 0.385, 0.36]);
  p.block(0, 0.9, 22, 24.4, top, roof - top, [0.36, 0.33, 0.28]);
};

/** 1010: buff brick over a limestone foot, narrow bathroom windows between the wide, pink walls and slate over the cornice, and a tank's house under copper. */
const at1010: Portrait = (p, front, left, right) => {
  const [tint, top] = [front[7], front[8]];
  const look = body(p, front, left, right, { bays: 11, cut: narrow(1, 5), pier: 0.2, wide: 0.47, tall: 0.55, belts: [7.4, 10.9, 35.3, 42.2], cornice: [0.4, 0.345, 0.265], over: 0.5, deck: DECK.ballast });
  const pink: Rgb = [0.4, 0.215, 0.16];
  const slate: Rgb = [0.13, 0.135, 0.145];
  penthouse(p, 14, 28.6, 4.1, 13, top, 2.8, { ...look, tint: pink, cut: CUT.even, bay: 3.6, storey: 2.8 });
  p.box(3.6, 10.4, 4.6, 12, top, 2.4, { ...look, tint: pink, cut: CUT.even, bay: 2.3, storey: 2.4, wide: 0.6 }, [F, B, F, F]);
  p.box(3.2, 10.8, 4.2, 12.4, top + 2.4, 1.7, roofing(slate), [0, 0, 0, 0], 0, [3, 0.4, 0.6, 0.6]);
  // The rest of the last floor, flush with the north wall, and pale roofs with skylights behind it.
  p.box(27.2, p.wide, 7, 26, top, 5, look, [W, R, R, F]);
  wing(p, 10.6, 27.2, 13, 30, top, 3.2, PALE, DECK.silver);
  wing(p, 3, 26, 30, 42, top, 4.2, dim(PALE, 0.8), DECK.pavers);
  for (const [u, v] of [[24.6, 14.4], [21.2, 14.2], [13, 19]] as const) p.block(u, u + 2, v, v + 1.3, top + 3.2, 0.7, WHITE);
  p.box(11.2, 16.2, 18, 23, top + 3.2, 1.9, glazed([0.06, 0.07, 0.075], 1.9), [F, F, F, F]);
  // The tank stands in a pale shaft at the middle, a white wall beside it.
  p.block(20.4, 25.3, 16, 21, top, 11.5, [0.42, 0.375, 0.3]);
  p.block(22.1, 23.6, 15.9, 16.1, top + 9.6, 1.1, IRON);
  hip(p, 19.6, 26.1, 15.2, 21.8, top + 11.5, 2.6, MINT, 3.1);
  p.block(17.6, 20, 18.6, 23, top + 3.2, 7.6, WHITE);
  p.block(4.6, 9, 22, 27, top, 5.6, dim(tint, 0.85));
  stacks(p, 1.6, [30, 36], top, 9, dim(tint, 0.8));
  garden(p, 1.2, 9, 1, 12, top, 2.3, 1.1, 2.8);
};

/** 1016: seven bays, a light coping, a metal screen that slopes round the roof, a white tower of machines and the city's plainest water tank. */
const at1016: Portrait = (p, front, left, right) => {
  const [tint, top] = [front[7], front[8]];
  body(p, front, left, right, { bays: 7, cut: narrow(1), pier: 0.15, wide: 0.47, tall: 0.55, belts: [13.4, 36.2, 43.1], cornice: [0.5, 0.48, 0.43] });
  const screen: Rgb = [0.25, 0.25, 0.225];
  p.box(0.5, p.wide - 0.5, 0.5, 31, top, 4.5, roofing(screen), [0, 0, 0, 0], 0, [2.6, 0, 1.5, 1.8]);
  // A brown deck behind the screen's glass edge, its furniture and an awning.
  p.box(2, p.wide - 2.3, 3, 3.12, top + 4.5, 0.9, glazed([0.2, 0.25, 0.25], 0.9), [F, F, B, B]);
  p.block(2.6, 12, 4, 24, top + 4.5, 0.12, [0.2, 0.15, 0.115]);
  for (const [u, v, tone] of [[4, 6, 0.09], [6.4, 9.4, 0.2], [9.6, 7.2, 0.12], [3.4, 13, 0.24], [11, 12.6, 0.16]] as const) p.block(u, u + 1.8, v, v + 1.6, top + 4.6, 0.85, [tone * 1.1, tone, tone * 0.85]);
  p.block(12.7, 20.3, 26, 33, top, 15.9, WHITE);
  p.box(13.4, 19, 26.4, 32, top + 15.9, 2.8, glazed([0.05, 0.065, 0.075], 2.8), [F, F, F, F]);
  p.block(13, 19.4, 26, 32.4, top + 18.7, 0.4, [0.42, 0.34, 0.24]);
  p.block(18.4, 22.4, 22, 31, top, 9, [0.27, 0.268, 0.262]);
  p.block(15, 17.4, 21, 24.6, top + 4.5, 3.6, [0.4, 0.32, 0.22]);
  p.tank(9.1, 22.1, top + 4.6, 2.55, [0.4, 0.33, 0.26], 9.8, STYLE.drum);
  p.block(3, 8, 32, 40, top, 6.2, [0.38, 0.3, 0.2]);
  stacks(p, 1.3, [42], top, 6, dim(tint, 0.8));
};

/** 1020: three bays of tall French windows to the north, two storeys' rooms in one, and one of ordinary windows at 83rd Street; a balustrade and terraces. */
const at1020: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, right, { bays: 5, wide: 0.36, tall: 0.55, belts: [], over: 0.9 });
  const tall: Look = { ...look, bay: 3.9, storey: (41.1 - p.y - 5.9) / 7, wide: 0.46, tall: 0.66, cut: CUT.paired };
  p.box(7.2, p.wide + 0.02, -0.16, 0.4, p.y, 41.1 - p.y, tall, [F, B, B, B], GROUND + DRESSED);
  p.box(7.2, p.wide + 0.02, -0.16, 0.4, 41.1, 4, { ...tall, storey: 4, tall: 0.72 }, [F, B, B, B], DRESSED);
  for (const y of [15, 41]) collar(p, y, 0.38, 0.42, left, right, tint);
  // Over the mansions its party wall is tan brick, with a few plain windows toward the back.
  p.box(p.wide - 0.3, p.wide + 0.04, 0.3, p.deep, p.y, top - p.y - 0.4, { ...look, style: STYLE.brick, tint: [0.36, 0.285, 0.2], bay: 5.6, wide: 0.24 }, [B, B, B, W]);
  penthouse(p, 3, p.wide - 1.6, 4.1, p.deep - 3, top, 1.9, { ...look, storey: 1.9, bay: 2.7, wide: 0.62, tall: 0.8, cut: CUT.even });
  penthouse(p, 5, p.wide - 5, 7, p.deep - 5, top + 1.9, roof - top - 1.9, { ...look, storey: roof - top - 1.9, tint: WHITE });
  p.block(p.wide - 1.3, p.wide, 11, 14, top, 5.2, WHITE);
  p.tank(6.4, 17, roof - 1, 1.95);
  garden(p, 1, p.wide - 1, 1, 8, top, 2.3, 0.8, 1.9);
};

/**
 * 1025 reaches the avenue by a porch in a garden; the house lies behind the mansions, tan brick in planted tiers with wide panes, a steel tank and a dark red
 * shaft on its roof. In its plot's terms the avenue is 28.5 m before the front.
 */
const at1025: Portrait = (p, front) => {
  const [roof, tint, low] = [front[4], front[7], front[8]];
  const look: Look = { style: STYLE.slab, tint, bay: 3.4, storey: 3.05, wide: 0.42, tall: 0.5, cut: SLAB.picture };
  const wide: Look = { ...look, bay: 4.6, storey: 3, wide: 0.7, tall: 0.62 };
  const x = (at: number): number => at - front[1];
  const tier = (x0: number, x1: number, v0: number, v1: number, y: number, h: number, as: Look): void => {
    p.box(x(x0), x(x1), v0, v1, y, h, as, [F, R, F, F], y === p.y ? GROUND : 0);
  };
  tier(121.6, 151, 1.6, 32, p.y, low - p.y, look);
  tier(122.4, 150, 4.6, 30, low, 6, wide);
  tier(124, 148, 6.6, 28, low + 6, roof - low - 6, wide);
  tier(125.5, 135.3, 0, 7, p.y, roof - 1.1 - p.y, wide);
  // The shaft and its white pergola, lift heads, and the drum of the tank.
  p.box(x(121.9), x(126), 3.6, 9.6, low - 8, roof - low + 7.4, { ...look, style: STYLE.brick, tint: [0.2, 0.115, 0.085] }, [B, B, W, B]);
  p.block(x(121.7), x(126.2), 3.4, 9.8, roof - 0.6, 1.4, WHITE);
  p.block(x(127.5), x(135), 11, 18, roof, 4.4, dim(tint, 1.05));
  p.block(x(141.6), x(146), 9, 15, roof, 4.6, WHITE);
  p.block(x(136), x(141.4), 14, 20, roof, 3.2, dim(tint, 0.9));
  p.tank(x(138.7), 17, roof + 2.4, 2.35, [0.27, 0.27, 0.28], 7.8, STYLE.drum);
  // Two lower wings stand back in the gap by 1020, over a dark yard.
  tier(108.4, 112.4, 2, 16.6, p.y, 34, look);
  tier(112.4, 117.2, 5, 16.6, p.y, 25, look);
  tier(113.6, 121.6, 22, 42, p.y, 49, { ...wide, storey: 2.9, bay: 4 });
  garden(p, x(122.6), x(150.4), 2.4, 5, low, 2.6, 1, 2.4);
  garden(p, x(125), x(147.4), 5.2, 9, low + 6, 3.1, 0.8, 1.8);
  p.block(2.2, p.wide - 2.2, -27.6, -22, p.y, 4.4, LIMESTONE);
  for (const [u, v] of [[3, -18], [9.5, -15], [5, -9], [10.6, -21], [2.4, -5], [8, -4]] as const) p.bush(u, v, p.y, p.kit.between(8, 13), p.kit.between(2.4, 3.6));
};

/** 1028 at 84th Street: a corner pavilion under a steep slate roof with green edges, one broad gabled dormer to the avenue. */
const at1028: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  body(p, front, left, right, { bays: 2, floors: 4, pier: 0.15, wide: 0.42, tall: 0.62, belts: [9.4, 13.6], trim: tint });
  const run = 2.5;
  hip(p, 0.2, p.wide - 0.2, 0.3, 9.4, top, 6.3, [0.13, 0.15, 0.16], run);
  p.block(run, p.wide - run, 2.7, 7, top + 6.25, 0.3, MINT);
  dormer(p, 3.9, 0.2, top + 0.1, 3.3, 3.1, dim(tint, 1.05), 3, CUT.paired);
  p.box(0.2, p.wide - 0.3, 9.4, p.deep - 0.4, top, 4.4, roofing([0.17, 0.18, 0.19]), [0, 0, 0, 0], 0, [0, 0, 0, 1.6]);
  for (const [u, v, h] of [[1.6, 10.6, 2.6], [4.4, 13.8, 1.8], [2.4, 18.4, 2.4]] as const) p.block(u, u + 2.1, v, v + 2.6, top + 4.4, h, WHITE);
  stacks(p, 0.5, [7.2, 16], top + 2, roof - top - 2, [0.36, 0.3, 0.23]);
};

/** 1030: limestone, broad windows at both ends of each floor and three narrow between, a white cornice under the last floor, a tower with an arch for its tank. */
const at1030: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, right, { bays: 5, cut: CUT.corners, pier: 0.2, wide: 0.49, tall: 0.56, belts: [15, 25.6, 35.9], out: 0, deck: DECK.silver });
  collar(p, 42.8, 0.42, 0.95, left, right, WHITE);
  collar(p, 42.4, 0.42, 0.5, left, right, tint);
  const white: Look = { ...look, tint: WHITE, bay: 2.9, storey: 2.95, wide: 0.5, tall: 0.78, cut: CUT.even };
  penthouse(p, 4.1, 12.9, 4.1, 12, top, 2.95, white);
  penthouse(p, 13.4, 17.1, 4.1, 11, top, 2.95, white);
  penthouse(p, 3.4, 16, 12, 22, top, roof - top - 1.6, { ...white, tint: PALE });
  wing(p, 3.6, 15.8, 12.2, 21.8, roof - 1.7, 0.4, WHITE, DECK.silver);
  p.block(0.1, 0.55, 0.4, p.deep - 0.4, top, 1.2, WHITE);
  // The tank's tower: a broad foot, a shaft with an open arch, a cornice and a drum over it.
  p.block(7.4, 14.8, 24.6, 32, top, 5.4, WHITE);
  p.block(9, 13.2, 26, 31, top + 5.4, 9.5, WHITE);
  p.block(10.3, 11.9, 25.9, 26.2, top + 6, 5, IRON);
  p.block(10.45, 11.75, 25.86, 26, top + 7.6, 2.4, COPPER);
  p.block(8.6, 13.6, 25.6, 31.4, top + 11.2, 0.5, WHITE);
  p.block(16, 18, 22, 28, top, 3.4, [0.42, 0.4, 0.36]);
  garden(p, 1.2, 4, 2, 12, top, 3.2, 0.7, 1.4);
};

/** 1035: dark brown brick with pale walls at its sides, windows in pairs, a white penthouse along the avenue. */
const at1035: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, right, { bays: 9, cut: CUT.paired, wide: 0.52, belts: [9.5, 12.8, 20.6, 42.8], cornice: [0.3, 0.265, 0.22], out: 0.5, over: 0.6 });
  p.box(-0.1, 0.3, 0.7, p.deep, p.y, top - p.y - 0.4, { ...look, tint: [0.47, 0.36, 0.25] }, [B, B, W, B]);
  penthouse(p, 2, p.wide - 6, 4.1, 21, top, 1.9, { ...look, tint: WHITE, storey: 1.9, bay: 3, wide: 0.6, tall: 0.75, cut: CUT.even });
  p.block(5, p.wide - 9, 9, 24, top + 1.9, roof - top - 1.9, WHITE);
  p.block(14, 21, 11, 18, roof, 6, tint);
  p.block(26, 32, 26, 33, top, 11, dim(tint, 1.05));
  p.tank(24, 15, roof - 0.1, 2.1);
  stacks(p, 2, [30, 35], top, 8, tint);
};

/** 1040: limestone, stepped back over its cornice, the tank's tower open in arches at the top. */
const at1040: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, right, { bays: 10, cut: narrow(2, 4), floors: 14, belts: [8, 11, 41], out: 0.6 });
  const step = (roof - top - 6.5) / 6;
  p.box(2.4, p.wide - 5, 2.4, p.deep - 1, top, 2 * step, look, [F, R, F, F]);
  p.box(5, p.wide - 9, 5, p.deep - 2, top + 2 * step, 2 * step, look, [F, R, F, F]);
  p.box(8.4, p.wide - 13, 7.4, p.deep - 3, top + 4 * step, 2 * step, look, [F, R, F, F]);
  p.box(11.6, p.wide - 15.4, 9, p.deep - 6, roof - 6.5, 6.5, { ...look, bay: 2.4, storey: 5, wide: 0.5, tall: 0.7, cut: CUT.even }, [F, F, F, F]);
  p.block(11.2, p.wide - 15, 8.6, p.deep - 5.6, roof, 0.5, tint);
  garden(p, 1.2, p.wide - 1.2, 1, 6, top, 2.6, 0.9, 2);
};

/** 1048 at the corner of 86th Street: red brick and limestone under slate. */
const at1048: Portrait = (p, front, left, right) => {
  const [roof, top] = [front[4], front[8]];
  body(p, front, left, right, { bays: 5, floors: 4, wide: 0.44, tall: 0.62, belts: [5.2, 9], trim: LIMESTONE, cornice: LIMESTONE });
  p.box(0.3, p.wide - 0.3, 0.3, p.deep - 0.3, top, roof - top, roofing(SLATE), [0, 0, 0, 0], 0, [3, 1, 1, 3]);
  for (const u of [2.4, 5.4, 8.6, 11.8]) dormer(p, u, 0.5, top + 0.2, 1.6, 2.4, LIMESTONE);
  stacks(p, 0.8, [6, 17], top, 8.4, [0.3, 0.17, 0.12]);
};

/** The slabs from after the war without strips of their own. */
const slab = (steps: number): Portrait => (p, front, left, right) => {
  const [, , , , roof, floors, style, tint] = front;
  const curtain = style === STYLE.glass;
  const look: Look = { style, tint, bay: curtain ? 1.55 : p.wide / Math.round(p.wide / 4.4), storey: (roof - p.y - 5.9) / (floors - 1), wide: curtain ? 0.92 : 0.56, tall: curtain ? 0.8 : 0.52, cut: SLAB.picture };
  const down = steps * look.storey;
  p.box(0, p.wide, 0, p.deep, p.y, roof - p.y - down, look, [F, R, left ? F : W, right ? F : W], GROUND);
  for (let k = 1; k <= steps; k += 1) p.box(left ? 2.4 * k : 0, p.wide - (right ? 2.4 * k : 0), 2.4 * k, p.deep - 1.5 * k, roof - down + (k - 1) * look.storey, look.storey, look, [F, R, F, F]);
  p.block(0.3 * p.wide, 0.66 * p.wide, 0.35 * p.deep, 0.66 * p.deep, roof, 5.4, dim(tint, 0.85));
};

/** 1014 between its two tall neighbours: two windows wide, an iron balcony, a verdigris mansard with three round dormers, a slate roof behind. */
const at1014 = mansion({ bays: 2, floors: 5, pier: 0.12, roof: MINT, ridge: 24, slope: 2.2, dormers: [0.22, 0.5, 0.78], dormer: 1.25, belts: [15.8], balcony: 1, rail: [0.075, 0.075, 0.08], back: 24.3, skin: [0.1, 0.105, 0.115] });

export const NORTH: Readonly<Record<number, Portrait>> = {
  1009: at1009, 1010: at1010, 1014: at1014, 1016: at1016, 1020: at1020, 1025: at1025,
  1026: mansion({ bays: 3, floors: 4, pier: 0.25, roof: MINT, ridge: 22.5, slope: 2.7, dormers: [0.24, 0.46, 0.68], dormer: 1.75, bow: [1.2, 8, 3], back: 24.4, lights: [2.9, 8.6] }),
  1027: mansion({ bays: 3, floors: 4, pier: 0.2, roof: MINT, ridge: 22.3, slope: 2.7, dormers: [0.18, 0.5, 0.81], dormer: 1.6, balcony: 2, back: 24.4, lights: [3.3, 8.6] }),
  1028: at1028, 1030: at1030,
  1033: mansion({ bays: 2, floors: 4, pier: 0.12, roof: [0.26, 0.27, 0.275], ridge: 22, slope: 3, dormers: [0.3, 0.72], dormer: 1.6, belts: [13.2], balcony: 2 }),
  1035: at1035, 1040: at1040, 1045: slab(0), 1048: at1048, 1050: slab(3),
};
