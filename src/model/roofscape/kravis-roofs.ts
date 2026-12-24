/**
 * The roofs of the Kravis Wing and the Petrie Court beside it (1990), read on the architects' aerial photograph with its camera solved (docs/research/exterior.md
 * section 7; heights are ±0.7 m). The wing's upper storeys stand over its galleries as one block with a dark glass wall toward the court; toward the park two
 * flights of mirror glass climb to its deck, and the lower one runs on over the court's west end. The court's own roof is a hipped ridge of glass between two such
 * cross roofs, the same at both ends. The solid parts are here; ../roche-south/kravis.ts places the glass and the bars under it, the core's step the corners over
 * the old front. Not seen in the photograph, so guesses: the block's faces to the south and to Fifth Avenue.
 */
import type { V3 } from '../lib/index.js';
import { COVER } from './fabric.js';
import { flightWithBlind, type Pane } from './sky-glass.js';
import { facing, type Roof } from './sheets.js';

/** The block's south and north faces, the wing's own south line, and where the court's glass ends against the old building's roof. */
const [SOUTH, WING, NORTH, OLD] = [-89.9, -88.05, -62.6, -49.45];
/** A hair over the galleries' roof (../roche-south/kravis.ts), and over the Wallace and Rockefeller wings' where the block overhangs their edge. */
const [ROOF, WALLACE, ROCKEFELLER] = [18.61, 18.01, 19.62];
const DECK = 28.1;
/** Where the block ends toward Fifth Avenue, and the line between the two older wings under its south edge. */
const [EAST, SEAM] = [-67.7, -97.2];

/** The glass wall toward the park: its line, a hair before the stone behind it, its two ends, its foot on a stone base and its head under the parapet. */
const PARK_WALL = { z: -138.22, x: [-88.1, -49.7], foot: 3, head: 18.4 } as const;
/** The strip of low roof behind the parapet to the park: its level, its two edges, the parapet's top, and that one's south end at the Wallace Wing's side wall, a hand past the line the wings share. */
export const PARK_STRIP = { y: 18.2, z0: -137.6, z1: -134.3, parapet: 18.75, south: -88.164 } as const;
/** A slope's foot and top, as level lines at [z, y]. */
interface Flight { readonly foot: readonly [number, number]; readonly top: readonly [number, number] }
const LOWER: Flight = { foot: [-134.9, 18.35], top: [-127.95, 23.95] };
const UPPER: Flight = { foot: [-127.6, 24.45], top: [-122.6, 28.3] };
/** The court's cross roofs: the lower flight's far side at the west end, and both sides of its twin at the east. */
const BACK: Flight = { foot: [-120.4, 18.65], top: [-126.2, 23.9] };
const TWIN: Flight = { foot: [-81.55, 18.65], top: [-75.6, 23.9] };
const LAST: Flight = { foot: [-67, 18.65], top: [-73.7, 23.9] };
/** The hipped ridge over the court: its eaves, its ridge and the feet of its hips. The north eave stands off the old front by the gutter on that front's coping. */
const TENT = { south: NORTH, north: -51.5, middle: -57.05, eave: 18.9, ridge: 22.7, from: -116.2, to: -85.7, ridgeFrom: -111, ridgeTo: -88.4 } as const;

const UP: V3 = [0, 1, 0];
const on = ([z, y]: readonly [number, number], x: number, up = 0): V3 => [x, y + up, z];
/** A flight between two places along the building, `up` over its own plane. */
const flight = ({ foot, top }: Flight, x0: number, x1: number, up = 0): [V3, V3, V3, V3] => [on(foot, x0, up), on(foot, x1, up), on(top, x1, up), on(top, x0, up)];
/** A place on a flight, by its height or by its Z. */
const atHeight = ({ foot, top }: Flight, x: number, y: number): V3 => [x, y, foot[0] + ((top[0] - foot[0]) * (y - foot[1])) / (top[1] - foot[1])];
const atZ = ({ foot, top }: Flight, x: number, z: number): V3 => [x, foot[1] + ((top[1] - foot[1]) * (z - foot[0])) / (top[0] - foot[0]), z];

/** The wing's glass toward the park: its wall, and the two flights over the galleries, the lower one with a strip of pale panes beside the court. */
export function kravisGlass(): Pane[] {
  const { z, x: [x0, x1], foot, head } = PARK_WALL;
  const wall: Pane = { bay: 'park', corners: [[x1, foot, z], [x0, foot, z], [x0, head, z], [x1, head, z]] };
  const slopes: Pane[] = [{ bay: 'flight', corners: flight(UPPER, SOUTH, NORTH, 0.06) }, ...flightWithBlind(flight(LOWER, SOUTH, OLD, 0.06), -67.2, -62.7)];
  return [wall, ...slopes.map(({ bay, corners }): Pane => ({ bay, corners: facing(corners, UP) }))];
}

/** The glass over the court: two cross roofs with the hipped ridge between them. A sheet apart from the wing's own, which is drawn over it when it stands before it. */
export function courtRoofGlass(): Pane[] {
  const { south, north, middle, eave, ridge, from, to, ridgeFrom, ridgeTo } = TENT;
  const [a, b, c, d]: [V3, V3, V3, V3] = [[south, eave, from], [north, eave, from], [north, eave, to], [south, eave, to]];
  const [p, q]: [V3, V3] = [[middle, ridge, ridgeFrom], [middle, ridge, ridgeTo]];
  const between = ({ foot: [z, y] }: Flight, end: number): V3[] => [[NORTH, y, z], [north, y, z], [north, eave, end], [NORTH, eave, end]];
  const court = [...[BACK, TWIN, LAST].map((f) => flight(f, NORTH, OLD)), between(BACK, from), between(TWIN, to), [d, a, p, q], [b, c, q, p], [a, b, p], [c, d, q]];
  return court.map((corners) => ({ bay: 'court', corners: facing(corners, UP) }));
}

/** The steel under the court's glass: lines on the glass that its rafters and beams follow. */
export function courtSteel(): (readonly [V3, V3])[] {
  const { south, north, middle, eave, ridge, from, to, ridgeFrom, ridgeTo } = TENT;
  const [west, half] = [south + 0.05, (ridge + eave) / 2];
  const lines: [V3, V3][] = [];
  for (const f of [LOWER, BACK, TWIN, LAST]) {
    for (let k = 0; k <= 6; k += 1) {
      const x = NORTH + 0.1 + ((OLD - NORTH - 0.6) * k) / 6;
      // Those of the lower flight stop short of the curb it stands on.
      lines.push([atHeight(f, x, f.foot[1] + (f === LOWER ? 0.3 : 0)), on(f.top, x)]);
    }
    for (const y of [f.foot[1] + 0.05, (f.foot[1] + f.top[1]) / 2, f.top[1] - 0.05]) lines.push([atHeight(f, NORTH, y), atHeight(f, OLD - 0.2, y)]);
  }
  for (const x of [west, north]) {
    for (let k = 0; k <= 10; k += 1) {
      const z = ridgeFrom + ((ridgeTo - ridgeFrom) * k) / 10;
      lines.push([[x, eave, z], [middle, ridge, z]]);
    }
    // The hips, and short rafters that die against them.
    for (const [corner, end] of [[from, ridgeFrom], [to, ridgeTo]] as const) {
      lines.push([[x, eave, corner], [middle, ridge, end]]);
      for (const t of [1 / 3, 2 / 3]) {
        const meet: V3 = [x + (middle - x) * t, eave + (ridge - eave) * t, corner + (end - corner) * t];
        lines.push([[x, eave, meet[2]], meet], [[meet[0], eave, corner], meet]);
      }
    }
    lines.push([[x, eave, from], [x, eave, to]], [[(x + middle) / 2, half, (from + ridgeFrom) / 2], [(x + middle) / 2, half, (to + ridgeTo) / 2]]);
  }
  lines.push([[middle, ridge, ridgeFrom], [middle, ridge, ridgeTo]]);
  for (const z of [from, to]) lines.push([[west, eave, z], [north, eave, z]]);
  return lines;
}

/** The corners where the cross roofs run on over the old front into the core's milky slopes: `x` and `y` its ridge's, `foot` its south slope's height at the front. */
export function oldFrontGlass({ x, y, foot }: { readonly x: number; readonly y: number; readonly foot: number }): Pane[] {
  const corners: V3[][] = [
    [on(LOWER.foot, OLD, 0.06), on(LOWER.top, OLD, 0.06), [x, y + 0.06, LOWER.top[0]]],
    [on(BACK.top, OLD), atHeight(BACK, OLD, foot), [x, y, BACK.top[0]]],
    [on(TWIN.top, OLD), atHeight(TWIN, OLD, foot), [x, y, TWIN.top[0]]],
    [on(LAST.foot, OLD), on(LAST.top, OLD), [x, y, LAST.top[0]]],
  ];
  return corners.map((list, k) => ({ bay: k === 0 ? 'flight' : 'court', corners: facing(list, UP) }));
}

/** Where the core's south slope meets the cross roofs, world Z from west to east: along its foot, `foot` high at the front, and along its ridge. */
export const oldFrontValleys = (foot: number) => ({ foot: [atHeight(BACK, OLD, foot)[2], atHeight(TWIN, OLD, foot)[2]], ridge: [BACK.top[0], TWIN.top[0]] }) as const;

/** The level strips along the cross roofs' tops over the old front, and the white bands down the lines where they meet the core's slopes, whose ends the core gives. */
export function oldFrontEdges(roof: Roof, core: { readonly x0: number; readonly foot: number; readonly x1: number; readonly ridge: number; readonly west: readonly [number, number]; readonly east: readonly [number, number] }): void {
  const { x0, foot, x1, ridge } = core;
  for (const [z0, z1] of [[LOWER.top[0], BACK.top[0]], [TWIN.top[0], LAST.top[0]]] as const) roof.box(COVER.steel, OLD, ridge - 0.3, z0, x1, ridge, z1, COVER.milkGable);
  for (const [f, [z0, z1], reach] of [[LOWER, core.west, -51.1], [LAST, core.east, -51.1]] as const) {
    // Its four corners lie on no plane, so it is two sheets that meet along a line between them.
    const [a, b, c, d]: [V3, V3, V3, V3] = [[x0, foot + 0.16, z0], [x1, ridge + 0.14, z1], [x1 - 1.3, ridge + 0.14, f.top[0]], [reach, f.foot[1] + 0.2, f.foot[0]]];
    roof.sheet(COVER.white, [a, b, c], 0.26).sheet(COVER.white, [a, c, d], 0.26);
  }
}

/** The block over the galleries: two storeys of dark glass wall, slate over navy, with a pale gleam under the coping of its western half; its deck and kerb, and the solids under the two flights. */
function block(roof: Roof): void {
  const west = UPPER.top[0];
  const band = UPPER.foot[1];
  roof.box(COVER.court, WING, ROOF, west, NORTH, band, EAST).box(COVER.courtTop, WING, band, west, NORTH, DECK, EAST, COVER.wing);
  roof.box(COVER.courtStrip, NORTH, 26.65, west + 0.1, NORTH + 0.03, DECK - 0.05, -95.8);
  roof.box(COVER.stucco, SOUTH, WALLACE, west, WING, DECK, SEAM, COVER.wing).box(COVER.stucco, SOUTH, ROCKEFELLER, SEAM, WING, DECK, EAST, COVER.wing);
  // Its white kerbs.
  roof.box(COVER.white, NORTH - 0.35, DECK, west + 0.35, NORTH, DECK + 0.25, EAST).box(COVER.white, SOUTH, DECK, west, NORTH, DECK + 0.27, west + 0.35);
  // Under the flights: a dark step between them, and along the lower one's foot a curb with a rusty face.
  const line = (z: number, x0: number, x1: number): V3[] => [atZ(LOWER, x0, z), atZ(LOWER, x1, z)];
  const strip = (from: number, to: number, x0: number, x1: number): V3[] => [...line(from, x0, x1), ...line(to, x1, x0)];
  // The court's dark wall runs on over the upper flight's end, its slate from the flight's foot up.
  const end = NORTH - 0.06;
  roof.extrude('x', [[UPPER.foot[0], ROOF], [UPPER.foot[0], band], [west, band], [west, ROOF]], end, NORTH, COVER.dark, COVER.court);
  roof.extrude('x', [[UPPER.foot[0], band], [west, UPPER.top[1]], [west, band]], end, NORTH, COVER.dark, COVER.courtTop);
  for (const [x0, x1, y0] of [[SOUTH, WING, WALLACE], [WING, end, ROOF]] as const) {
    roof.under(COVER.dark, flight(UPPER, x0, x1), y0, COVER.dark).under(COVER.dark, strip(PARK_STRIP.z1, LOWER.top[0], x0, x1), y0, COVER.steel);
    roof.box(COVER.dark, x0, y0, LOWER.top[0], x1, 23.75, UPPER.foot[0]);
  }
  for (const [x0, x1, y0, top] of [[SOUTH, WING, WALLACE, COVER.dark], [WING, NORTH, PARK_STRIP.y, COVER.dark], [NORTH, OLD, PARK_STRIP.y, COVER.white]] as const) {
    roof.under(top, strip(LOWER.foot[0], PARK_STRIP.z1, x0, x1), y0, COVER.rust);
  }
  // The court sees the last of them from below, so its inner side is boarded white.
  roof.under(COVER.white, strip(PARK_STRIP.z1, PARK_STRIP.z1 + 0.06, NORTH, OLD), PARK_STRIP.y, COVER.white);
  // Pale edges: along the lower flight's top and up the upper one's ends.
  roof.rail(COVER.milkGable, [SOUTH, 24.05, LOWER.top[0]], [OLD, 24.05, LOWER.top[0]], 0.14, 0.14);
  for (const x of [SOUTH + 0.08, NORTH - 0.08]) roof.rail(COVER.white, on(UPPER.foot, x, 0.14), on(UPPER.top, x, 0.14), 0.14, 0.16);
}

/** What stands on the block's deck: the lift house of buff stone, white screens, chillers and their pipes, hatches and small hoods. */
function plant(roof: Roof): void {
  const y = DECK;
  // The lift house: two pale roofs with a sunk dark yard between them.
  roof.box(COVER.buffStone, -89.6, y, -118.8, -81.5, 30.6, -113, COVER.wing).box(COVER.buffStone, -89.6, y, -108.5, -81.5, 31.2, -105.5, COVER.wing);
  roof.box(COVER.dark, -89.2, y, -112.95, -81.9, 28.9, -108.55, COVER.shadow).box(COVER.buffStone, -81.85, y, -112.95, -81.5, 30.6, -108.55).box(COVER.buffStone, -89.6, y, -112.95, -89.25, 30.6, -108.55);
  roof.box(COVER.white, -88, 30.6, -118, -84.6, 30.85, -115.6).box(COVER.steel, -84, 31.2, -107.8, -82.4, 31.9, -106.3);
  // The long white screen along the south edge, and before it a strip of small units under a pipe rack.
  roof.box(COVER.white, -89.8, y, -95.8, -89.5, 29.5, -73.7).box(COVER.dark, -88.9, y, -96.1, -81.7, y + 0.25, -70.9, COVER.shadow);
  roof.box(COVER.buff, -88.4, y, -99.2, -85.4, 29.9, -96.8, COVER.umber).box(COVER.frame, -84.9, y, -99.2, -81.8, 29.6, -97, COVER.steel);
  for (let k = 0; k < 9; k += 1) {
    const z = -95.6 + 2.75 * k;
    roof.box(COVER.steel, -88.4, y, z, -86.4, y + (k % 3 === 1 ? 1.5 : 1.1), z + 1.9, k % 2 === 0 ? COVER.white : COVER.blueGrey);
    roof.box(COVER.blueGrey, -85.9, y, z + 0.3, -84, y + 1.75 - 0.2 * (k % 4), z + 2.2, k % 3 === 0 ? COVER.dark : COVER.steel);
    if (k % 2 === 0) roof.box(COVER.white, -83.6, y, z, -82, y + 0.9, z + 1.3);
  }
  roof.box(COVER.steel, -86.35, y + 1.95, -96, -85.95, y + 2.1, -71.2).box(COVER.steel, -83.95, y + 1.95, -96, -83.65, y + 2.1, -71.2);
  // The white box and the great dark unit beside it, and what lies about them.
  roof.box(COVER.white, -80, y, -79.5, -77.5, 29.5, -71.5).box(COVER.curtain, -77.2, y, -80.2, -73.6, 30.1, -71.8, COVER.shadow).box(COVER.white, -73.2, y, -79, -71.9, 29.3, -72.6);
  for (const [x, z, w, d, h] of [[-71, -78.5, 1.6, 1.6, 0.9], [-68.6, -73.4, 1.8, 1.4, 1.1], [-71.2, -74.8, 1.3, 1.9, 0.7], [-79.4, -83.2, 2.2, 1.2, 0.8], [-75.6, -83, 1.4, 1.4, 1.2], [-66.6, -72, 1.2, 1.5, 0.6]] as const) roof.box(COVER.steel, x, y, z, x + w, y + h, z + d, h > 0.85 ? COVER.white : COVER.dark);
  // White hatches in rows, a grille, and the grey screen before the block's east edge.
  for (const x of [-74, -69]) for (const z of [-97.7, -94, -90.5, -84]) roof.box(COVER.white, x - 0.65, y, z - 0.6, x + 0.65, y + 0.42, z + 0.6);
  for (const [x, z] of [[-80, -91], [-80, -87.8], [-67, -80.4], [-67.5, -76.5], [-73.5, -110.5], [-76, -105.7], [-74, -102.5], [-79.7, -102.3], [-76.3, -117]] as const) roof.box(COVER.white, x - 0.55, y, z - 0.55, x + 0.55, y + 0.4, z + 0.55);
  roof.box(COVER.louvre, -70.5, y, -115.5, -67.5, y + 0.35, -113.5, COVER.shadow).box(COVER.steel, -88.5, y, -69.75, -63.5, 30.9, -69.45, COVER.milkGable);
}

/** Round the court's glass: the brown gutter on the old front's coping, the cross roofs' level tops and the walls that end them there, the flat past the last slope. */
function courtEdges(roof: Roof): void {
  const { north, eave, from, to } = TENT;
  roof.box(COVER.stucco, north, ROOF, BACK.foot[0], -49.62, eave, TWIN.foot[0], COVER.umber).box(COVER.white, north - 0.05, eave, from, north + 0.2, eave + 0.12, to);
  for (const [p, q] of [[LOWER, BACK], [LAST, TWIN]] as const) {
    const [z0, z1] = [Math.min(p.top[0], q.top[0]), Math.max(p.top[0], q.top[0])];
    roof.box(COVER.steel, NORTH, 23.62, z0, OLD, 23.9, z1, COVER.milkGable);
    const edge = (f: Flight, y: number): [number, number] => [atHeight(f, 0, y + 0.1)[2], y];
    roof.extrude('x', [edge(p, ROOF), edge(p, 23.61), edge(q, 23.61), edge(q, ROOF)], OLD - 0.14, OLD, COVER.stucco);
  }
  roof.box(COVER.steel, NORTH, ROOF, LAST.foot[0], OLD, 18.85, -64.95, COVER.umber);
  // Two pale units on that gutter, by the court's cross roofs.
  for (const [z0, z1] of [[-120.3, -116.7], [-84, -82]] as const) roof.box(COVER.milkGable, north + 0.25, eave, z0, -49.66, 19.7, z1, COVER.pale);
}

/** The head of the wall toward the park: its white parapet, and the drains in the strip of roof behind it. */
function parkWall(roof: Roof): void {
  const { x: [x0, x1], head } = PARK_WALL;
  const { y, z0, parapet, south } = PARK_STRIP;
  roof.box(COVER.steel, south, 18.01, -138.2, x1, head, -137.9).box(COVER.white, south, head, -138.34, x1, parapet, -137.9);
  roof.box(COVER.steel, x0, 18.01, -137.9, x1, y + 0.03, z0, COVER.drab).box(COVER.steel, x0, y + 0.005, z0, x1, y + 0.03, -135.15, COVER.drab);
  roof.box(COVER.umber, WING, y, -135.15, OLD - 0.25, y + 0.1, LOWER.foot[0]);
  for (const x of [-79, -67.6]) roof.box(COVER.umber, x - 0.45, y, -136, x + 0.45, y + 0.12, -135.15);
}

export function kravisRoofs(roof: Roof): void {
  block(roof);
  plant(roof);
  courtEdges(roof);
  parkWall(roof);
}
