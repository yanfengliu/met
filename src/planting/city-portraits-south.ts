/**
 * The houses of Fifth Avenue's row south of 82nd Street, as ./city-portraits.ts has those north of it: 1001's striped slab beside 998's palazzo, 995 under its
 * garden, 993 stepping up to its tower, the slabs by 79th, and the mansions beyond. The row goes on past 78th Street in ./city-past.ts.
 */
import { CUT, DRESSED, GROUND, SIDE, SLAB, STYLE, dim, plain, roofing } from './city-kit.js';
import type { Look, Rgb } from './city-kit.js';
import { LIMESTONE } from './city-houses.js';
import { MINT, body, dormer, garden, hip, mansion, penthouse, stacks } from './city-parts.js';
import type { Portrait } from './city-parts.js';

const { front: F, rear: R, few: W, blind: B } = SIDE;
const TILE: Rgb = [0.3, 0.12, 0.075];
const DARK_COPPER: Rgb = [0.085, 0.16, 0.135];
const glazed = (tint: Rgb, storey: number): Look => ({ style: STYLE.glass, tint, bay: 1.5, storey, wide: 0.92, tall: 0.86, cut: 0 });
/** A blank party wall of common brick. */
const party = (tint: Rgb): Look => ({ style: STYLE.brick, tint, bay: 4, storey: 3, wide: 0, tall: 0, cut: 0 });

/** 1001: a thin limestone front with four strips of window and panel, blank above them where it leans in to a false gable; tan brick at its sides. */
const at1001: Portrait = (p, front, left, right) => {
  const [roof, tint, flat] = [front[4], front[7], front[8]];
  const h = flat - p.y;
  const blank = 64.5;
  const strips: Look = { style: STYLE.slab, tint: [0.62, 0.64, 0.64], bay: p.wide, storey: (blank - p.y - 5.5) / 21, wide: 0.99, tall: 0.7, cut: SLAB.strips + 0.5 };
  const flank: Look = { ...strips, tint: [0.33, 0.25, 0.175], bay: 4.6, wide: 0.24, tall: 0.45, cut: SLAB.picture };
  p.box(0, p.wide, 0.5, p.deep, p.y, h, flank, [B, R, left ? F : R, right ? F : R], GROUND);
  // The front's stone stands before the strips, which are one bay each. They end in a window, for their last panel lies behind the gable's foot.
  const cuts = [2.8, 6.6, 8.5, 10.3, 12.05, 13.85, 15.8, 19.6];
  for (let k = 0; k < cuts.length; k += 2) {
    const [a, b] = [cuts[k] ?? 0, cuts[k + 1] ?? 0];
    p.box(a, b, 0.36, 0.8, p.y, blank + 0.8 - p.y, { ...strips, bay: b - a }, [F, B, B, B], GROUND + DRESSED);
  }
  // The belts of 998's front run on over the stone between them, thin grooves and three broad ones with a ledge, and once more under the gable.
  const edges = [0, ...cuts, p.wide];
  for (let k = 0; k < edges.length; k += 2) {
    const [a, b] = [edges[k] ?? 0, edges[k + 1] ?? 0];
    p.block(a, b, 0, 0.7, p.y, blank - p.y, tint);
    for (const y of [13.6, 17.8, 26, 28.5, 40.6, 44, 62.2]) p.block(a, b, -0.03, 0.05, y, 0.24, dim(tint, 0.5));
    for (const y of [13.6, 28.5, 44, 62.2]) p.block(a, b, -0.16, 0.05, y + 0.24, 0.55, dim(tint, 0.97));
  }
  p.box(0, p.wide, 0, 2.2, blank, 10.6, plain(tint), [0, 0, 0, 0], 0, [0.6, 0.2, 3.1, 2.5]);
  p.block(2.9, p.wide - 2.3, 0.48, 2.05, blank + 9.7, 1, dim(tint, 0.74));
  p.block(5, 16, 7, 15, flat, roof - flat, dim(flank.tint, 0.95));
  p.block(7, 12, 8, 13, roof, 2, [0.3, 0.29, 0.27]);
};

/** 998: a limestone palace of twelve floors in three tiers, small windows wide apart, balconies on the belts, a bracketed cornice, a low metal roof. */
const at998: Portrait = (p, front, left, right) => {
  const [tint, top] = [front[7], front[8]];
  const look = body(p, front, left, right, { bays: 7, wide: 0.29, tall: 0.52, belts: [13.6, 16.6, 26.6, 29.3, 41.4], out: 1.45, cornice: dim(tint, 1.08) });
  const floor = (k: number): number => p.y + 4.5 + (k - 1) * look.storey;
  for (const [k, from, to] of [[4, 1, 2], [4, 3, 4], [4, 5, 6], [8, 1, 6]] as const) {
    const [a, b] = [(from + 0.12) * look.bay, (to - 0.12) * look.bay];
    p.block(a, b, -0.8, 0.1, floor(k) - 0.1, 0.26, tint);
    p.block(a, b, -0.8, -0.66, floor(k) + 0.16, 0.85, dim(tint, 0.94));
  }
  hip(p, 0.4, p.wide - 0.4, 0.4, p.deep - 0.4, top, 3.5, [0.15, 0.136, 0.124], 6.4);
  p.block(3, 4.6, 14.1, 16.2, top + 1.6, 4.4, [0.42, 0.37, 0.29]);
  p.block(12.6, 14, 18, 19.6, top + 2.4, 3, [0.36, 0.22, 0.14]);
  p.box(12.5, 14.1, 17.9, 19.7, top + 5.4, 0.9, roofing([0.36, 0.22, 0.14]), [0, 0, 0, 0], 0, [0.8, 0.8, 0.7, 0.7]);
  p.block(17, 23, 20, 27, top + 3.4, 2.4, [0.3, 0.29, 0.275]);
  stacks(p, 26, [22, 28], top + 2.6, 3.4, dim(tint, 0.8));
};

/** 995: yellow brick over a limestone foot, sashes in pairs with pale panels between, a copper cornice, a garden of real trees on the roof. */
const at995: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  body(p, front, left, right, { bays: 5, floors: 15, cut: CUT.paired, wide: 0.5, tall: 0.6, belts: [7.4, 10.4, 42], cornice: DARK_COPPER, out: 1.15 });
  penthouse(p, 2, 12, 4.1, 16, top, 2.4, { ...glazed([0.3, 0.29, 0.26], 2.4), bay: 2.4 });
  // White awnings before it, and the long pale roof at the back.
  p.box(2, 12, 2.5, 4.2, top + 1.6, 0.8, plain([0.55, 0.54, 0.51]), [0, 0, 0, 0], 0, [0, 0, 1.4, 0]);
  p.block(3, 17, 17, 31, top, roof - top - 2.4, [0.4, 0.39, 0.365]);
  p.block(8, 14, 21, 27, roof - 2.4, 2.4, dim(tint, 0.85));
  p.block(1, 2.2, 28, 30, top, 6, dim(tint, 0.8));
  // Small trees two and three deep along 81st Street, and a hedge on the avenue.
  garden(p, p.wide - 6.4, p.wide - 0.8, 0.9, 30, top, 1.8, 2.8, 4.6);
  garden(p, p.wide - 9.6, p.wide - 3.8, 3.4, 22, top, 2.4, 2, 3.8);
  garden(p, 0.8, p.wide - 7, 0.9, 3, top, 1.2, 0.9, 1.7);
};

/** 993: limestone to a cornice, then tier over tier to a narrow tower with a small red roof. */
const at993: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, right, { bays: 7, floors: 13, wide: 0.36, tall: 0.54, belts: [8, 11, 38.6] });
  const tier = (a: number, b: number, f: number, g: number, from: number, to: number, bays: number): void => {
    p.box(a, b, f, g, from, to - from, { ...look, bay: (b - a) / bays, storey: (to - from - 1) / Math.max(1, Math.round((to - from) / 3.3)) }, [F, R, F, B]);
    p.block(a - 0.35, b + 0.35, f - 0.35, g + 0.35, to - 0.7, 0.42, tint);
  };
  tier(2.3, 19.8, 2.4, 25, top, 48.5, 6);
  tier(2.5, 18.4, 5.1, 22, 48.5, 57.2, 5);
  tier(4.6, 16.4, 6.8, 19, 57.2, 60.6, 3);
  tier(6.6, 14.5, 8.1, 16.1, 60.6, 70.7, 3);
  hip(p, 6.8, 14.3, 8.3, 15.9, 70.7, roof - 70.7, TILE, 3);
  // Its party wall over 991 is tan brick with a few windows, and the one toward 995 pale and blank.
  p.box(-0.04, 0.3, 0.3, p.deep, p.y, top - p.y - 0.4, { ...look, style: STYLE.brick, tint: [0.37, 0.3, 0.215], bay: 5.2, wide: 0.24 }, [B, B, W, B]);
  p.box(19.9, 20.6, 3, 25, top, 11, { ...party([0.4, 0.37, 0.32]), style: STYLE.slab }, [B, B, B, B]);
  for (const u of [3.4, 17.4]) p.block(u - 0.7, u + 0.7, 3.6, 6, 48.5, 2.8, dim(tint, 0.92));
  stacks(p, 1.6, [22], top, 9, dim(tint, 0.8));
  garden(p, 1.1, p.wide - 1.1, 0.9, 4, top, 3.4, 0.8, 1.6);
};

/** 991: brown brick between limestone, a bow two floors high from one balustrade to the next, a green mansard with dormers of its own copper. */
const at991 = mansion({ bays: 3, floors: 4, stone: LIMESTONE, caps: dim(MINT, 0.62), roof: dim(MINT, 0.72), ridge: 17.1, slope: 2, dormers: [0.2, 0.5, 0.8], dormer: 1.35, bow: [0.48, 7.62, 2], back: 18.3, skin: [0.12, 0.125, 0.13] });

/** 990: narrow, limestone to the avenue, a blank brown wall to the north, a tan box of a penthouse at that corner. */
const at990: Portrait = (p, front, left, right) => {
  const [roof, top] = [front[4], front[8]];
  const look = body(p, front, left, right, { bays: 3, wide: 0.42, belts: [8, 36.9], out: 0.8 });
  const brown: Rgb = [0.2, 0.13, 0.092];
  p.box(p.wide - 0.3, p.wide + 0.04, 0.7, p.deep, 12, top - 13.4, party(brown), [B, B, B, B]);
  penthouse(p, 1.5, p.wide, 0.4, 9, top, roof - top, { ...look, tint: [0.38, 0.29, 0.2], bay: 6.4, wide: 0.3 });
  p.block(2, 6.4, 11, 17, top, 7.4, [0.36, 0.29, 0.21]);
  p.raisedTank(4, 21.5, top, 2.7, 1.8, brown);
};

/** 988 at 80th Street: limestone, three pairs of windows on the avenue and eight single ones on the street, dark glass and pale canopies over it. */
const at988: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  body(p, front, left, right, { bays: 3, cut: CUT.paired, pier: 0.1, wide: 0.5, tall: 0.56, belts: [8, 12.7, 33.7, 41.1], cornice: dim(tint, 1.1), out: 0.6 });
  p.box(3, p.wide - 1.8, 6, 22, top, roof - top, glazed([0.05, 0.055, 0.06], 3.7), [F, F, F, F]);
  for (const v of [8, 12.5, 17]) p.box(p.wide - 5.4, p.wide - 1.2, v, v + 3.8, roof - 1, 2, plain([0.52, 0.52, 0.5]), [0, 0, 0, 0], 0, [1.5, 1.5, 1.6, 1.6]);
  p.block(4, 9, 12, 19, roof, 3.6, [0.24, 0.235, 0.23]);
  garden(p, 1, p.wide - 0.8, 0.9, 23, top, 1.3, 0.9, 1.9);
};

/** 985: tan piers from the ground to the sky before dark glass and two stacks of balconies, a blank side and a tan box on top. */
const at985: Portrait = (p, front, left, right) => {
  const [tint, top] = [front[7], front[8]];
  const h = top - p.y;
  const look: Look = { style: STYLE.slab, tint: [0.24, 0.17, 0.125], bay: p.wide / 7, storey: (h - 5.9) / 24, wide: 0.66, tall: 0.6, cut: SLAB.picture };
  p.box(0, p.wide, 1.7, p.deep, p.y, h, look, [F, R, left ? F : B, right ? F : B], GROUND);
  p.box(p.wide - 0.2, p.wide + 0.05, 1, p.deep, p.y, h + 0.5, { ...look, tint }, [B, B, B, B]);
  // From 80th Street south, in shares of the front: what lies between the piers, and the piers, one of them set back.
  const from = (share: number): number => p.wide * (1 - share);
  const strip = (a: number, b: number, v: number, as: Partial<Look>): void => {
    p.box(from(b), from(a), v, v + 1, p.y, h - 0.6, { ...look, bay: p.wide * (b - a), wide: 0.99, ...as }, [F, B, B, B], GROUND + DRESSED);
  };
  const [porch, dark] = [{ tint: [0.42, 0.42, 0.41], cut: SLAB.balcony }, { tall: 0.74, cut: SLAB.strips }] as const;
  strip(0.02, 0.22, 1, porch);
  strip(0.58, 0.7, 1, porch);
  for (const [a, b] of [[0.27, 0.37], [0.41, 0.5], [0.75, 0.84]] as const) strip(a, b, 1.2, dark);
  for (const [a, b, v, l] of [[0, 0.03, 0, 0.8], [0.22, 0.265, 0, 0.85], [0.37, 0.415, 0, 1.12], [0.5, 0.58, 0.8, 0.6], [0.7, 0.75, 0, 0.9], [0.84, 0.89, 0, 1.12], [0.97, 1, 0, 0.8]] as const) p.block(from(b), from(a), v, 1.8, p.y, h + 0.6, dim(tint, l));
  p.block(13.6, 22.4, 4.5, 12.5, top, 8.7, [0.5, 0.39, 0.27]);
  p.block(3, 12, 5, 13, top, 3.4, dim(tint, 0.8));
};

/** 980 at 79th Street: dark brown brick, buff stacks of wide windows up its fronts, a dark loggia under a pale slab, a great maroon box over that. */
const at980: Portrait = (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const h = top - p.y;
  const look: Look = { style: STYLE.slab, tint, bay: p.wide / 5, storey: (h - 5.9) / 24, wide: 0.5, tall: 0.55, cut: SLAB.picture };
  p.box(0, p.wide, 0, p.deep, p.y, h, look, [F, R, F, right ? F : W], GROUND);
  const buff: Rgb = [0.46, 0.41, 0.325];
  p.box(5.2, 10.7, -0.5, 0.4, p.y, h + 0.4, { ...look, tint: buff, bay: 5.5, wide: 0.72 }, [F, B, B, B], GROUND);
  // The same on 79th Street.
  for (const v of [8, 23]) p.box(-0.5, 0.4, v, v + 6, p.y, h + 0.4, { ...look, tint: buff, bay: 6, wide: 0.72 }, [B, B, F, B], GROUND);
  p.box(1, p.wide - 0.4, 1, 26, top, roof - top - 0.7, glazed([0.05, 0.05, 0.055], roof - top - 0.7), [F, F, F, F]);
  p.block(-0.3, p.wide, -0.3, 27, roof - 0.7, 0.7, [0.44, 0.4, 0.34]);
  p.block(4.8, p.wide, 2.9, 16.2, roof, 11.6, [0.12, 0.072, 0.062]);
  p.block(6.4, 11.6, 2.75, 3, roof + 3.6, 6.4, [0.27, 0.24, 0.165]);
  p.block(6, 11, 17, 24, roof, 4.6, [0.26, 0.24, 0.22]);
};

/** 974 at the corner of 79th Street: a French Gothic house under steep slate with copper edges, tall stone dormers on both streets. */
const at974: Portrait = (p, front, left) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, true, { bays: 4, floors: 3, wide: 0.44, tall: 0.62, belts: [8] });
  const rise = roof - top;
  p.box(0.2, p.wide - 0.3, 0.3, p.deep, top, rise, roofing([0.09, 0.095, 0.112]), [0, 0, 0, 0], 0, [4, 0, 3.8, 3.8]);
  p.block(3.9, p.wide - 4, 4, p.deep, roof - 0.15, 0.4, MINT);
  for (const u of [2.7, 7.8]) dormer(p, u, 0.3, top - 0.2, 2.2, 4.4, look.tint);
  for (const v of [5, 12.5, 21]) {
    p.box(p.wide - 2.6, p.wide - 0.25, v, v + 2.3, top - 0.2, 4.6, { ...look, bay: 2.3, storey: 4.6, wide: 0.55, tall: 0.7 }, [B, B, B, F]);
    p.box(p.wide - 2.6, p.wide - 0.15, v - 0.1, v + 2.4, top + 4.4, 1.8, plain(tint), [0, 0, 0, 0], 0, [1, 1, 0, 0]);
  }
  stacks(p, 2, [9, 19], roof - 2, 4.2, dim(tint, 0.8));
};

/** The two limestone fronts south of it, their windows between columns, dark copper roofs low behind a balustrade; the northern has a loggia over it. */
const bowed = (loggia: boolean): Portrait => (p, front, left, right) => {
  const [roof, tint, top] = [front[4], front[7], front[8]];
  const look = body(p, front, left, right, { bays: Math.round(p.wide / 2.6), wide: 0.44, tall: 0.62, belts: [5, 16.4], over: 0.9 });
  p.box(0.22 * p.wide, 0.78 * p.wide, -0.5, 0.3, p.y, 15.4 - p.y, { ...look, bay: 2.5, wide: 0.5 }, [F, B, B, B], GROUND);
  hip(p, 0.6, p.wide - 0.6, loggia ? 9 : 2.4, 21, top, roof - top - 0.4, DARK_COPPER, 3.4);
  if (loggia) p.box(1, p.wide - 0.8, 2, 8.6, top, roof - top + 0.7, { ...look, tint: [0.42, 0.33, 0.23], storey: 4.4, wide: 0.62, tall: 0.78 }, [F, F, F, F]);
  stacks(p, p.wide - 0.5, [12, 18], top, roof - top + 1.6, dim(tint, 0.75));
};

export const SOUTH: Readonly<Record<number, Portrait>> = {
  972: bowed(false), 973: bowed(true), 974: at974, 980: at980, 985: at985, 988: at988, 990: at990, 991: at991, 993: at993, 995: at995, 998: at998, 1001: at1001,
};
