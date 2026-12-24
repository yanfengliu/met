/**
 * The roofs over the European Paintings galleries, the museum's oldest blocks: since the skylights project of 2018 to 2025 a rim of glass slopes round the
 * whole, meeting in a brown seamed ridge; pale decks with glass lanterns over the northern half, a second, inner slope round a sunk court over the southern;
 * the medieval hall's brown roof between two aisles of glass; light wells, plant and buff brick between them. The rooms' own ceilings and laylights lie
 * well under all this (src/model/core/), so everything here is a shell.
 * Evidence: docs/research/exterior.md section 7. Where nothing shows (undersides, feet inside the courts) it is a guess.
 */
import type { BufferGeometry } from 'three';

import { A_HALF, COPING_TOP_Y, ROOF_Y, VAUX_WEST_Z } from '../core/constants.js';
import { RAISED_600, subtractRects } from '../core/layout.js';
import { CORE_COPING_TOP_Y } from '../frame.js';
import type { V3 } from '../lib/index.js';
import { COVER, type Cover } from './fabric.js';
import { oldFrontEdges, oldFrontGlass, oldFrontValleys } from './kravis-roofs.js';
import type { Rect, Roof } from './sheets.js';
import { panes } from './sky-glass.js';

/** A glass slope: its foot and its ridge, each a level line at `at` across the way it runs, from `from` to `to` along it. */
interface Edge { readonly at: number; readonly y: number; readonly from: number; readonly to: number }
interface Slope { readonly along: 'x' | 'z'; readonly foot: Edge; readonly ridge: Edge }

const [SOUTH, NORTH, WEST, EAST] = [-49.6, 49.4, -135.2, -67.6];
const [FOOT, RIDGE, DECK, COURT] = [19.2, 23.9, 24.8, 20.6];
/** Where the rim's ridges run: the west's, the south's, the east's; and the inner slopes' upper edges. */
const TOP = { west: -127.4, south: -45.4, east: -73.4, westIn: -125.3, southIn: -43.1, eastIn: -75.5 } as const;
/** North of here the inner slopes give way to decks. */
const TURN = -15;
/** The west slope's northern end leans over the American Wing's corner: where its foot stops, and its ridge. */
const HIP = { foot: 51.4, x: 45.1 } as const;
/** The Petrie Court's cross roofs run on over the old front and cut the south slope short at both ends; its height where their glass meets it there. */
const FRONT = 19.37;
const CUT = oldFrontValleys(FRONT);
/** The flat box over gallery 600 (raised over the roofs beside it) that holds the gallery's own light. */
const ANNEX: Rect = [-10, TOP.eastIn, 10.1, -66.85];
const RIM = {
  west: { along: 'x', foot: { at: WEST, y: FOOT, from: SOUTH, to: HIP.foot }, ridge: { at: TOP.west, y: RIDGE, from: TOP.south, to: HIP.x } },
  south: { along: 'z', foot: { at: SOUTH, y: FOOT, from: CUT.foot[0], to: CUT.foot[1] }, ridge: { at: TOP.south, y: RIDGE, from: CUT.ridge[0], to: CUT.ridge[1] } },
  east: { along: 'x', foot: { at: EAST, y: FOOT, from: SOUTH, to: NORTH }, ridge: { at: TOP.east, y: RIDGE, from: TOP.south, to: NORTH } },
  westIn: { along: 'x', foot: { at: -120, y: COURT, from: -37.9, to: TURN }, ridge: { at: TOP.westIn, y: RIDGE, from: TOP.southIn, to: TURN } },
  southIn: { along: 'z', foot: { at: -37.9, y: COURT, from: -120, to: -81.8 }, ridge: { at: TOP.southIn, y: RIDGE, from: TOP.westIn, to: TOP.eastIn } },
  eastIn: { along: 'x', foot: { at: -81.8, y: COURT, from: -37.9, to: TURN }, ridge: { at: TOP.eastIn, y: RIDGE, from: TOP.southIn, to: TURN } },
} as const satisfies Record<string, Slope>;

/** The part of a slope between `a` and `b` along it and from share `t0` to `t1` of its height. */
function pane(roof: Roof, cover: Cover, slope: Slope, a: number, b: number, t0 = 0, t1 = 1): void {
  const { along, foot, ridge } = slope;
  const point = (which: 'from' | 'to', t: number): V3 => {
    const mix = (p: number, q: number): number => p + (q - p) * t;
    const end = mix(foot[which], ridge[which]);
    const place = which === 'from' ? Math.max(a, end) : Math.min(b, end);
    const across = mix(foot.at, ridge.at);
    return along === 'x' ? [place, mix(foot.y, ridge.y), across] : [across, mix(foot.y, ridge.y), place];
  };
  roof.sheet(cover, [point('from', t0), point('to', t0), point('to', t1), point('from', t1)], 0.22, COVER.white);
}

/** A level strip of brown seamed metal along a ridge. */
const cap = (roof: Roof, [x0, z0, x1, z1]: Rect, y: number = RIDGE): void => {
  roof.box(COVER.white, x0, y - 0.22, z0, x1, y + 0.08, z1, COVER.brown);
};

function rim(roof: Roof): void {
  const whole = [-200, 200] as const;
  // West: glass to the ridge over the southern half; over the northern a band of brown metal between the glass and the deck's edge. White joints part its lengths.
  const joints = [-14.8, 23.3] as const;
  const split = (-129.1 - WEST) / (TOP.west - WEST);
  pane(roof, COVER.milk, RIM.west, -60, joints[0] - 0.3);
  pane(roof, COVER.white, RIM.west, joints[0] - 0.3, joints[0] + 0.3);
  pane(roof, COVER.milk, RIM.west, joints[0] + 0.3, joints[1] - 0.35, 0, split);
  pane(roof, COVER.white, RIM.west, joints[1] - 0.35, joints[1] + 0.35, 0, split);
  pane(roof, COVER.milk, RIM.west, joints[1] + 0.35, 60, 0, split);
  pane(roof, COVER.brown, RIM.west, joints[0] + 0.3, 60, split);
  // The slope's northern end runs under the American Wing's own: a white flashing between the two, a gutter of brown metal along the other's edge.
  roof.sheet(COVER.white, [[HIP.foot, FOOT + 0.06, WEST], [HIP.foot + 1.1, FOOT + 0.06, WEST - 1.3], [HIP.x + 0.35, RIDGE + 0.06, TOP.west - 0.1], [HIP.x, RIDGE + 0.06, TOP.west]], 0.26);
  pane(roof, COVER.milk, RIM.south, ...whole);
  oldFrontEdges(roof, { x0: SOUTH, foot: FOOT, x1: TOP.south, ridge: RIDGE, west: [WEST, TOP.west], east: [EAST, TOP.east] });
  pane(roof, COVER.milk, RIM.east, whole[0], ANNEX[0]);
  pane(roof, COVER.milk, RIM.east, ANNEX[2], whole[1]);
  pane(roof, COVER.milk, RIM.westIn, ...whole);
  pane(roof, COVER.milk, RIM.southIn, ...whole);
  pane(roof, COVER.milk, RIM.eastIn, ...whole);
  cap(roof, [TOP.south, TOP.west, TURN, TOP.westIn]);
  cap(roof, [TOP.south, TOP.westIn, TOP.southIn, TOP.eastIn]);
  cap(roof, [TOP.south, TOP.eastIn, ANNEX[0], TOP.east]);
  cap(roof, [ANNEX[2], TOP.eastIn, NORTH, TOP.east]);
  // Gutters behind the east slope's foot, and the south slope's on the old front's coping.
  for (const [x0, x1] of [[SOUTH, ANNEX[0]], [ANNEX[2], NORTH]] as const) roof.box(COVER.steel, x0, ROOF_Y, EAST, x1, FOOT - 0.25, ANNEX[3]);
  roof.box(COVER.steel, SOUTH, CORE_COPING_TOP_Y, WEST, SOUTH + 0.35, FOOT - 0.25, EAST);
  // A white hatch and two stubs on the southern ridge.
  roof.box(COVER.white, -46.2, 23, -106.3, -43.6, 24.8, -103.8);
  for (const z of [-107.6, -98.8]) roof.box(COVER.stucco, -43.6, RIDGE + 0.08, z, -42.9, RIDGE + 0.75, z + 0.7);
  // Snow guards along the brown metal's lower edge.
  for (let x = joints[0] + 1.2; x < HIP.x; x += 2.05) {
    const y = FOOT + (RIDGE - FOOT) * split;
    roof.box(COVER.white, x, y - 0.02, -129.3, x + 0.32, y + 0.2, -129);
  }
  // A catwalk with its rail along the glass's foot, and the gutter behind the stone front.
  roof.box(COVER.steel, SOUTH, FOOT - 0.42, WEST - 1.5, NORTH, FOOT - 0.22, WEST + 0.2);
  for (const y of [FOOT + 0.3, FOOT + 0.8]) roof.box(COVER.steel, SOUTH, y, WEST - 1.46, NORTH, y + 0.05, WEST - 1.41);
  for (let x = SOUTH + 1; x < NORTH; x += 2.05) roof.box(COVER.steel, x, FOOT - 0.22, WEST - 1.47, x + 0.05, FOOT + 0.85, WEST - 1.4);
  // A stone face over the cornice of the old front of 1880, from the head of the Lehman Wing's lean-to up to the gutter.
  roof.box(COVER.stone, -A_HALF, COPING_TOP_Y + 0.01, VAUX_WEST_Z - 0.4, A_HALF, FOOT - 0.42, WEST - 0.4);
}

/** The northern half: three pale decks on buff brick round a court, with the lanterns on them. */
function decks(roof: Roof): void {
  const low = ROOF_Y;
  roof.box(COVER.brick, TURN, low, -126.9, NORTH, DECK, -118.7, COVER.pale);
  roof.box(COVER.brick, 40, low, -118.7, NORTH, DECK, -83.9, COVER.pale);
  roof.box(COVER.brick, TURN, low, -83.9, NORTH, DECK, TOP.eastIn, COVER.pale);
  // Flashings round their outer edges, and the grey wall over the American Wing's glass.
  roof.box(COVER.white, TURN, RIDGE - 0.3, TOP.west, NORTH, DECK + 0.12, -126.9).box(COVER.white, ANNEX[2], RIDGE + 0.08, TOP.eastIn, NORTH, DECK + 0.1, TOP.eastIn + 0.25);
  roof.box(COVER.steel, NORTH, 15, TOP.west, NORTH + 0.25, DECK + 0.12, EAST + 0.8);
  const long = [[-12.2, 13.8], [15.5, 23.2]] as const;
  for (const [x0, x1] of long) roof.lantern([x0, -125.9, x1, -119.9], DECK, 1.45).lantern([x0, -83.1, x1, -77], DECK, 1.45);
  roof.lantern([25.6, -125.9, 35.5, -122.2], DECK).lantern([25.6, -80.9, 35.5, -77], DECK);
  for (const [z0, z1] of [[-125.9, -122.2], [-118.1, -113.9], [-110.8, -106.5], [-103.8, -99.3], [-96.4, -92.1], [-89.2, -85], [-80.9, -76.7]] as const) roof.lantern([41, z0, 48.9, z1], DECK);
  for (const [x, z] of [[-13.8, -124.6], [37.7, -124.4], [-13.8, -78.1], [37.8, -78.4]] as const) roof.vent(x, DECK, z, 1.75, 0.95);
  // Gallery 600's own light over the east range: a flat frame with a dark blue pane.
  for (const [x0, z0, x1, z1] of subtractRects(ANNEX, [[RAISED_600[0] - 0.15, RAISED_600[1] - 0.15, RAISED_600[2] + 0.15, RAISED_600[3] + 0.55]])) roof.box(COVER.stucco, x0, ROOF_Y, z0, x1, 21, z1);
  roof.box(COVER.stucco, ANNEX[0], 21, ANNEX[1], ANNEX[2], 25, ANNEX[3], COVER.white);
  roof.sheet(COVER.blue, [[-7.9, 25.2, -72.8], [6.7, 25.2, -72.8], [6.7, 25.45, -68.1], [-7.9, 25.45, -68.1]], 0.2);
}

/** What stands in the northern court: two raised roofs with plant, a glass ridge, three small pyramids and the well with its tall green windows. */
function northCourt(roof: Roof): void {
  const floor = 19.3;
  const well: Rect = [24.4, -95.3, 37, -83.9];
  for (const [x0, z0, x1, z1] of subtractRects([14.4, -107.1, 40, -83.9], [well])) roof.box(COVER.stucco, x0, ROOF_Y, z0, x1, floor, z1, COVER.pale);
  for (const [x0, x1] of [[14.8, 27.5], [27.9, 39.7]] as const) {
    roof.box(COVER.brick, x0, ROOF_Y, -118.7, x1, 26.1, -107.1, COVER.pale);
    roof.box(COVER.white, x0, 26.1, -118.7, x0 + 0.3, 26.4, -107.1).box(COVER.white, x1 - 0.3, 26.1, -118.7, x1, 26.4, -107.1).box(COVER.white, x0 + 0.3, 26.1, -118.7, x1 - 0.3, 26.4, -118.4);
  }
  roof.box(COVER.pale, 16, 26.1, -112, 18.6, 28.2, -108.1);
  roof.box(COVER.pale, 29.6, DECK, -120.4, 38.5, 28, -118.7).box(COVER.pale, 29.6, 26.4, -118.7, 38.5, 28, -114.7);
  for (const x of [32.9, 34.3]) roof.box(COVER.steel, x, DECK, -120.44, x + 1.1, DECK + 2.2, -120.4);
  roof.tent({ slope: COVER.sea, end: COVER.sea }, [15.6, -95.5, 23.7, -85.6], floor, [19.6, -92.6, 19.6, -88.5], 21.3);
  for (const [x0, x1] of [[15.2, 22.8], [24.1, 28.8], [31.5, 35.9]] as const) {
    const inset = Math.min(2.4, (x1 - x0) / 2 - 0.3);
    roof.tent({ slope: COVER.milk }, [x0, -105.4, x1, -96.4], floor, [(x0 + x1) / 2, -105.4 + inset, (x0 + x1) / 2, -96.4 - inset], floor + 1.5);
  }
  for (const x of [27.6, 30.45, 32.75]) roof.box(COVER.green, x, 19.6, -84, x + 1.48, 22.4, -83.9);
  for (const x of [24.4, 29.7, 34.6]) roof.box(COVER.brick, x, DECK, -84, x + 0.7, DECK + 0.55, -83.3);
}

/** What stands in the southern court. */
function southCourt(roof: Roof): void {
  const floor = COURT - 0.25;
  const wells: readonly Rect[] = [[-30.2, -96.6, -25.4, -83.9], [-36.4, -117.7, -27, -108.8]];
  for (const [x0, z0, x1, z1] of subtractRects([-37.9, -120, -12.2, -81.8], [...wells, [TURN, -120, -12.2, -118.7], [TURN, -83.9, -12.2, -81.8]])) roof.box(COVER.stucco, x0, ROOF_Y, z0, x1, floor, z1, COVER.pale);
  for (const [x0, z0, x1, z1, top] of [[-24.5, -118.7, -13.8, -109.4, 26.6], [-21.3, -109.4, -12.2, -100.7, 26.3], [-32.6, -101.3, -26.3, -96.6, 23], [-34, -109, -29.2, -101.6, 23]] as const) {
    roof.box(COVER.brick, x0, floor, z0, x1, top, z1, COVER.pale);
    roof.box(COVER.white, x0, top, z0, x0 + 0.3, top + 0.25, z1).box(COVER.white, x0 + 0.3, top, z0, x1, top + 0.25, z0 + 0.3);
  }
  roof.box(COVER.louvre, -13.8, 23.3, -117.3, -13.74, 25.5, -112.9);
  // A great white duct along the south slope's foot, and two pipes that run on from it over the western well.
  roof.box(COVER.white, -37, floor, -108.5, -34.05, 22.4, -100.6).box(COVER.louvre, -34.8, 22.4, -106.6, -34.2, 22.45, -102);
  for (const x of [-36.1, -34.9]) roof.box(COVER.white, x, 20.9, -119.9, x + 0.75, 21.6, -108.5);
}

/** The medieval hall's roof: half its section from the ridge, shallow over the middle and steeper at its edges, with a white gutter along each. */
const NAVE: readonly (readonly [x: number, y: number])[] = [[0, 25.25], [4.9, 24.5], [7, 23.35]];
/** Its ends stand against the decks; its gutters' outer edges, where the aisles' glass begins; and that glass's foot on the south and on the north. */
const AISLE = { from: -118.7, to: -83.9, top: 7.8, south: 12.2, north: 13.3 } as const;

/** The medieval hall's brown roof, its ridge no wider than the nave under it, and a slope of old glass over the aisle on each side. */
function nave(roof: Roof): void {
  const { from, to, top } = AISLE;
  const parapet = from + 0.3;
  for (const s of [-1, 1]) {
    NAVE.slice(1).forEach(([x1, y1], k) => {
      const [x0, y0] = NAVE[k] ?? [0, 0];
      roof.sheet(COVER.nave, [[s * x0, y0, parapet], [s * x0, y0, to], [s * x1, y1, to], [s * x1, y1, parapet]], 0.3, COVER.nave);
    });
    roof.box(COVER.white, Math.min(s * 7, s * top), 22.7, from, Math.max(s * 7, s * top), 23.2, to);
    const foot = s > 0 ? AISLE.north : AISLE.south;
    const low = 23.05 - 0.6 * (foot - top);
    roof.extrude('z', [[s * top, ROOF_Y], [s * foot, ROOF_Y], [s * foot, low], [s * top, 23.05]], from, to, [COVER.steel, COVER.steel, COVER.sea, COVER.white], COVER.white);
  }
  roof.box(COVER.white, AISLE.north, ROOF_Y, from, 14.4, 19.85, to);
  // Its western end is a brick gable that stands a little over the deck behind it.
  const section = NAVE.map(([x, y]): [number, number] => [x, y - 0.32]);
  roof.extrude('z', [...section.map(([x, y]): [number, number] => [-x, y]).reverse(), ...section.slice(1), [7, 22.7], [-7, 22.7]], parapet, parapet + 0.3, COVER.brick);
  roof.box(COVER.brick, -7, 22.7, from, 3.4, 25.45, parapet, COVER.brown);
  for (const [x, z] of [[1.9, -116], [-2.7, -115.8], [2.1, -86.6], [-3, -86.8]] as const) {
    const y = 25.25 - Math.abs(x) * 0.153;
    roof.box(COVER.dark, x - 0.75, y - 0.3, z - 0.75, x + 0.75, y + 0.35, z + 0.75);
    roof.vent(x, y + 0.35, z, 1.2, 0.72);
  }
}

/** The corners of the Petrie Court's glass that lie over the old front, among the slopes. */
export const oldFrontSheet = (): BufferGeometry => panes(oldFrontGlass({ x: TOP.south, y: RIDGE, foot: FRONT }));

export function coreRoofs(roof: Roof): void {
  rim(roof);
  decks(roof);
  northCourt(roof);
  southCourt(roof);
  nave(roof);
}
