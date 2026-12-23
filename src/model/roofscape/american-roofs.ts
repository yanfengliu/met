/**
 * The roofs of the American Wing of 1980 and round the Engelhard Court, and the Sackler Wing's, read on the architects' aerial photograph with its camera
 * solved (docs/research/exterior.md section 7; heights are ±0.7 m). One long slope of glass climbs from the park over the court and on over the wing; north of
 * the court it is milky and ends in a dark slope that looks north. Before it lie fifteen low ridges, behind it a pale deck a storey higher and the pit where
 * the 1924 wing's old roof holds the plant. What is glass to the rooms under it is drawn by the wings themselves, with ./sky-glass.ts.
 */
import type { V3 } from '../lib/index.js';
import { COVER } from './fabric.js';
import type { Roof } from './sheets.js';

/** The long slope's plane: its foot at the head of the court's west wall, its top at the court's eaves. */
const FOOT = { z: -138.15, y: 19.25 };
const TOP = { z: -127.6, y: 24.1 };
const RATE = (TOP.y - FOOT.y) / (TOP.z - FOOT.z);
export const slopeAt = (y: number): number => FOOT.z + (y - FOOT.y) / RATE;

/** The wing's own west slope, from the stone wall's head to the ridges' edge; south and north it turns its corners in strips barred across only. */
export const WEST_SLOPE = { x: [87.7, 91.2, 138, 140.45], foot: { y: 14.85, z: -160.95 }, top: { y: 19.9, z: -154.5 } } as const;
/** What the ridges stand on, over the galleries' laylights: its top is their gutters. */
const GUTTER = 20.25;
const RIDGES = { x: 94.4, pitch: 2.88, count: 15, z: -150, rise: 1.05, longFrom: 123, longTo: -122.5 } as const;
/** The pale deck over the 1924 wing and north of it, and where the milky slope ends. */
const DECK = { y: 23.5, x0: 105.7, x1: 138, z1: -97.9, step: 117, clerestory: -119.2 } as const;
const MILK = { x0: 94.3, foot: 122.75, top: 23.72 } as const;
/** The 1924 wing's old roof, inside its parapet, holds the plant. */
const OLD = 18.83;

/** The ridged roof over the park galleries, with the two strips of glass at its west edge and the one along its south. */
function ridges(roof: Roof): void {
  const { x, pitch, count, z, rise } = RIDGES;
  const [x0, x1] = [x, x + pitch * count];
  roof.box(COVER.white, 91.3, 19.65, -154.4, 138, GUTTER, -135.6, COVER.dark).box(COVER.white, MILK.foot, 19.65, -135.6, 138, GUTTER, DECK.clerestory, COVER.dark);
  const back = slopeAt(GUTTER + rise) - 0.05;
  for (let k = 0; k < count; k += 1) {
    const [a, b] = [x0 + k * pitch + 0.11, x0 + (k + 1) * pitch - 0.11];
    const [middle, end] = [(a + b) / 2, (a + b) / 2 > RIDGES.longFrom ? RIDGES.longTo : back];
    roof.tent({ slope: COVER.ridge, end: COVER.steel }, [a, z, b, end], GUTTER, [middle, z, middle, end], GUTTER + rise);
  }
  for (const [from, foot, top] of [[x0, -152.2, z - 0.05], [92.3, -154.25, -152.6]] as const) {
    roof.sheet(COVER.blue, [[from, GUTTER + 0.05, foot], [x1, GUTTER + 0.05, foot], [x1, GUTTER + 0.72, top], [from, GUTTER + 0.72, top]], 0.2);
  }
  roof.box(COVER.dark, 92.3, GUTTER, -152.6, x1, GUTTER + 0.68, -152.45);
  const outer = WEST_SLOPE.x[0];
  roof.sheet(COVER.ridge, [[outer, 19.75, -154.3], [94.35, 20.6, -154.3], [94.35, 20.6, slopeAt(20.6)], [outer, 19.75, slopeAt(19.75)]], 0.2);
  roof.rail(COVER.white, [outer, 19.95, -154.5], [outer, 19.95, -138.1], 0.28, 0.55);
}

/** The white bars that edge the west slope, and the dark gutter along its foot over the stone wall. */
function edges(roof: Roof): void {
  const { x, foot, top } = WEST_SLOPE;
  for (const at of x) roof.rail(COVER.white, [at, foot.y + 0.1, foot.z], [at, top.y + 0.1, top.z], 0.16, 0.24);
  roof.rail(COVER.white, [x[0] - 0.14, top.y + 0.28, top.z], [x[3] + 0.14, top.y + 0.28, top.z], 0.34, 0.5);
  roof.box(COVER.dark, x[0], 14.1, foot.z, x[3], foot.y, foot.z + 0.4);
}

/** The milky slope and the dark one that ends it: one solid, whose back walls look on the pit and stand against the deck. */
function endOfSlope(roof: Roof): void {
  const { x0, foot, top } = MILK;
  const [low, high, east, bottom] = [slopeAt(GUTTER), slopeAt(top), DECK.clerestory - 0.15, 19.65];
  const w = DECK.step;
  roof.face(COVER.milkSlope, [[foot, GUTTER, low], [x0, GUTTER, low], [x0, top, high], [w, top, high]]);
  roof.face(COVER.curtain, [[foot, GUTTER, east], [foot, GUTTER, low], [w, top, high], [w, top, east]]);
  // Its foot, a course deep, then its back faces and its underside.
  roof.face(COVER.steel, [[foot, bottom, low], [x0, bottom, low], [x0, GUTTER, low], [foot, GUTTER, low]]).face(COVER.steel, [[foot, bottom, east], [foot, bottom, low], [foot, GUTTER, low], [foot, GUTTER, east]]);
  roof.face(COVER.stucco, [[x0, bottom, low], [x0, bottom, high], [x0, top, high], [x0, GUTTER, low]]);
  roof.face(COVER.stucco, [[x0, bottom, high], [w, bottom, high], [w, top, high], [x0, top, high]]);
  roof.face(COVER.stucco, [[w, bottom, high], [w, bottom, east], [w, top, east], [w, top, high]]);
  roof.face(COVER.stucco, [[w, bottom, east], [foot, bottom, east], [foot, GUTTER, east], [w, top, east]]);
  roof.face(COVER.steel, [[x0, bottom, low], [w, bottom, low], [w, bottom, high], [x0, bottom, high]]).face(COVER.steel, [[w, bottom, low], [foot, bottom, low], [foot, bottom, east], [w, bottom, east]]);
  roof.rail(COVER.white, [x0 + 0.6, top + 0.16, high + 0.12], [w + 0.1, top + 0.16, high + 0.12], 0.3, 0.3);
}

/** The pale deck, the band of windows under its west edge, and what stands on it. */
function deck(roof: Roof): void {
  const { y, x0, x1, z1, step, clerestory } = DECK;
  const west = slopeAt(MILK.top) + 0.02;
  roof.box(COVER.stucco, x0, 19.65, west, step, y, z1, COVER.pale).box(COVER.stucco, step, GUTTER, clerestory, x1, y, z1, COVER.pale);
  roof.box(COVER.clerestory, step, GUTTER, clerestory - 0.12, x1, y - 0.16, clerestory);
  for (let k = 8; k <= RIDGES.count; k += 1) {
    const x = RIDGES.x + RIDGES.pitch * k;
    for (const at of [x - 0.42, x - 0.14]) if (at > MILK.foot && at < x1 - 0.2) roof.box(COVER.white, at, GUTTER, clerestory - 0.24, at + 0.14, y - 0.16, clerestory - 0.12);
  }
  roof.box(COVER.white, step - 0.1, y - 0.16, clerestory - 0.3, x1 + 0.15, y + 0.2, clerestory + 0.1).box(COVER.white, x0 - 0.12, y - 0.2, west + 0.3, x0 + 0.2, y + 0.2, z1);
  roof.box(COVER.white, x0 + 1.2, y, west + 0.4, x0 + 1.45, y + 0.14, z1).box(COVER.white, 135.95, y, clerestory + 0.2, 136.2, y + 0.14, z1);
  // The stair's little pyramid, the air plant's boxes and duct, a raised patch of the old roof.
  roof.box(COVER.white, 113, y, -108.7, 118.7, y + 0.18, -102.7).tent({ slope: COVER.bottle }, [113.1, -108.6, 118.6, -102.8], y + 0.18, [115.85, -105.7, 115.85, -105.7], y + 1.9);
  roof.box(COVER.white, 109.3, y, -115.4, 112, y + 1.3, -111.7).box(COVER.white, 112.9, y, -127.2, 114.6, y + 1.1, -124.6).box(COVER.white, 120, y, -101.4, 120.9, y + 0.9, -99.4);
  roof.box(COVER.white, 116.7, y, -112, 118.9, y + 0.8, -110.3).box(COVER.white, 119.6, y, -103.8, 135.9, y + 0.3, -103.5).box(COVER.white, 113.2, y, -122.9, 116.6, y + 0.3, -116.4, COVER.buff);
  // The north wall's head: a gutter between white edges, and past the deck a dark slope down to it.
  roof.box(COVER.white, x1, 19.65, WEST_SLOPE.top.z + 0.1, 139.28, 21.6, clerestory, COVER.grey);
  roof.box(COVER.white, x1 - 0.12, 21.5, WEST_SLOPE.top.z + 0.1, x1 + 0.12, 21.85, clerestory - 0.3);
  roof.sheet(COVER.curtain, [[x1, y, clerestory], [140.35, 21.85, clerestory], [140.35, 21.85, z1], [x1, y, z1]], 0.3, COVER.steel);
}

/** The old roof between the court and the deck: two great fans, a pleated tent of white sheet over the coils, ducts. */
function pit(roof: Roof): void {
  roof.box(COVER.white, 100.2, OLD, -124.4, 105, OLD + 1.05, -111.9).tent({ slope: COVER.white }, [100.2, -124.4, 105, -111.9], OLD + 1.05, [102.6, -124.4, 102.6, -111.9], 23);
  for (const z of [-118.6, -108.2]) roof.fan(97.95, OLD, z, 2.5, 1.75);
  roof.box(COVER.steel, 95.2, OLD, -125.8, 99.6, 20.9, -122.2).box(COVER.steel, 96, OLD, -114.6, 99.4, 20.6, -111).box(COVER.white, 95.05, 20.2, -121.9, 95.55, 20.75, -104);
  roof.box(COVER.pale, 95, 20.2, -100.5, DECK.x0, 20.32, -96.1).box(COVER.clay, 96.9, 20.32, -99.9, 98.9, 20.6, -97.2);
}

export function americanWing(roof: Roof): void {
  ridges(roof);
  edges(roof);
  endOfSlope(roof);
  deck(roof);
  pit(roof);
}

/** Round the court's own glass: the slope's upper corner over the old wing, the gutter between court and galleries, and the north wall's white head. */
export function courtEdges(roof: Roof): void {
  const strip: readonly V3[] = [[52, 18.8, -138.1], [54, 19.2, -138.15], [45.3, 24.05, -127.6], [44.3, 23.8, -127.6]];
  roof.sheet(COVER.fawn, strip, 0.3, COVER.steel);
  roof.box(COVER.steel, 51.3, 20.28, -127.5, 53.9, 24.08, -97.9, COVER.grey).box(COVER.steel, 49.45, 20.2, -134.3, 53.3, 20.28, -96.1, COVER.grey);
  roof.box(COVER.white, 94.3, 24.05, -127.4, 95.15, 24.6, -103.3);
  roof.box(COVER.white, 53.9, 19.11, -138.42, 87.62, 19.3, -138.12).box(COVER.dark, 53.9, 19.11, -138.12, 87.62, 19.24, -137.95);
}

/** The Sackler's head over the hung ceiling, and south of the temple over the storerooms: eleven low ridges of dull glass, hipped to the north behind a white beam. */
export function sackler(roof: Roof): void {
  const [y, north] = [21.3, 144.85];
  roof.box(COVER.steel, 118, 20.65, -97.5, north, y, -41.3, COVER.dark).box(COVER.steel, 99.2, 20.95, -41.3, north, y, -35.5, COVER.dark);
  roof.box(COVER.stucco, 102.2, 15, -95.9, 118, y, -58.2, COVER.dark).box(COVER.stucco, 99.2, 15, -58.2, 118, y, -41.3, COVER.dark);
  roof.box(COVER.pale, 118, y, -97.5, north, y + 0.08, -95.95);
  const pitch = (95.9 - 35.6) / 11;
  for (let k = 0; k < 11; k += 1) {
    const [z0, z1] = [-95.9 + k * pitch + 0.27, -95.9 + (k + 1) * pitch - 0.27];
    const middle = (z0 + z1) / 2;
    const south = middle > -58.2 ? 99.35 : 102.35;
    roof.tent({ slope: COVER.sackler, back: COVER.shadow }, [south, z0, north - 0.15, z1], y, [south, middle, north - 2.6, middle], y + 0.95);
  }
  roof.box(COVER.white, north, 21.36, -96, 146.05, 21.8, -35.5);
}
