/**
 * Gallery 304, between Byzantium and the Medieval Sculpture Hall (docs/research/interior-images.md #183 and #184): matt blue-grey walls on a black marble
 * base, two boxed piers with a wide collar where the 1880 building's iron columns stand, a white ceiling crossed by deep beams on the piers' lines, black
 * tracks with small lamps, and round-headed recesses about the lower doorways into galleries 300 and 301. The south wall and the stair block in the
 * north-east corner stand on the floor map's lines. Heights are read on #183, its scale set by the ciborium, 5.49 m high; the arms behind the partitions
 * are plain.
 */
import { INNER_EAST_Z } from '../core/layout.js';
import type { P2, Pen } from './pen.js';
import { CLEAR, eastCorridor, LINTEL_Y, SIDE_WAY_Z } from './building.js';
import { BAY } from './byzantine.js';
import { arched, band, BLACK_MARBLE, BLUE_GREY, casing, CORNICE, DARK_WOOD, DRESSED, field, PIER_CAP, PIER_COLLAR, PIER_FOOT, reveal, rim, square, strip, wallAt, WHITE } from './fabric.js';
import { FLOOR } from './tones.js';

const HIGH = 6.35;
/** The 1880 walls' faces, the map's partitions, their coats, and the arms' depth, 2.3 m as on the map. */
const [WALL_X, WEST, EAST] = [13.6, -82.22, INNER_EAST_Z] as const;
export const ROOM = { south: -8.7, north: 8.66, west: WEST + 0.05, east: EAST - 0.05, alcove: -74.9 } as const;
const [COAT, ARM_Z] = [0.05, -70.1] as const;
const DOOR = 2.62;
const THICK = 0.2;
/** The boxed piers: their middles, half their width, the collar and what goes on above it. */
export const PIERS = { x: 3, z: -75.06, half: 0.52, collar: 3.1, upper: 0.48 } as const;
const BEAM = { half: 0.48, drop: 0.4 } as const;

/** A wall's black base between its doors, `z` out. */
function base(pen: Pen, stops: readonly number[], z: number): void {
  pen.use(BLACK_MARBLE);
  for (let k = 0; k + 1 < stops.length; k += 2) strip(pen, stops[k] ?? 0, 0, stops[k + 1] ?? 0, 0.29, z, z + 0.035);
}

/** The 1880 front from inside: the arch to gallery 303 on limestone pilasters, and either side a doorway in a round-headed recess. */
function eastWall(pen: Pen): void {
  pen.at(wallAt(0, EAST, 'west')).use(BLUE_GREY);
  const axis = arched(0, 1.292, 0, BAY.cap);
  const outer = 12 - CLEAR / 2;
  const top = LINTEL_Y - FLOOR;
  const ways = ([-1, 1] as const).map((s) => { const [a, b] = eastCorridor(s < 0 ? 1 : -1); return { mid: -(a + b) / 2, half: (b - a) / 2 - 0.008 }; });
  const [left, right] = ways;
  if (left === undefined || right === undefined) return;
  const recess = ({ mid }: typeof left): P2[] => arched(mid, 1.3, 0, 2.9);
  field(pen, -WALL_X, 0, WALL_X, HIGH, COAT, [square(-outer - CLEAR, -outer, 0, top), recess(left), axis, recess(right), square(outer, outer + CLEAR, 0, top)]);
  for (const s of [-1, 1]) reveal(pen, square(Math.min(s * outer, s * (outer + CLEAR)), Math.max(s * outer, s * (outer + CLEAR)), 0, top), 0, COAT);
  for (const way of [left, right]) {
    const [a, b] = [way.mid - way.half, way.mid + way.half];
    pen.use(BLUE_GREY);
    reveal(pen, recess(way), 0.004, COAT);
    // The door's head hangs lower than the passage behind it.
    pen.board([[way.mid - 1.3, 0], ...square(a, b, 0, DOOR), ...recess(way).slice(1).reverse()], -0.03, 0.004, 'fb');
    pen.use(DARK_WOOD);
    casing(pen, a, b, DOOR, 0.15, 0.004, 0.075, -0.03);
    strip(pen, a - 0.2, DOOR + 0.15, b + 0.2, DOOR + 0.2, 0.004, 0.13);
    // Its leaves stand open against the passage's sides.
    for (const [x0, x1] of [[a, a + 0.03], [b - 0.03, b]] as const) pen.box(x0, 0.01, -0.95, x1, DOOR - 0.02, -0.06);
  }
  pen.use(DRESSED);
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [1.292, 2.02] : [-2.02, -1.292];
    strip(pen, a, 0, b, BAY.cap, COAT, COAT + 0.12, 'zyY');
    const round: P2[] = s > 0 ? [[a, COAT + 0.12], [b, COAT + 0.12], [b, COAT]] : [[a, COAT], [a, COAT + 0.12], [b, COAT + 0.12]];
    pen.run(round, 0, PIER_FOOT);
    pen.run(round, BAY.cap, PIER_CAP);
  }
  const head = [arched(0, 1.292, BAY.cap, BAY.cap), arched(0, 1.6, BAY.cap, BAY.cap)] as const;
  band(pen, head[0], head[1], COAT + 0.08);
  rim(pen, head[1].slice(1, -1), COAT, COAT + 0.08);
  reveal(pen, head[0].slice(1, -1), 0, COAT + 0.08);
  pen.use(BLUE_GREY);
  for (const s of [-1, 1]) strip(pen, s * PIERS.x - BEAM.half, 0, s * PIERS.x + BEAM.half, HIGH - 0.4, COAT, COAT + 0.07, 'zyY');
  base(pen, [-ROOM.north, left.mid - 1.3, left.mid + 1.3, -2.02, 2.02, right.mid - 1.3, right.mid + 1.3, -ROOM.south], COAT);
}

/** The Medieval Sculpture Hall's end wall, up to the stone round its doorway. */
function westWall(pen: Pen): void {
  pen.at(wallAt(0, WEST, 'east')).use(BLUE_GREY);
  const stone = arched(0, 2.32, 0, 3.596);
  field(pen, ROOM.south, 0, WALL_X, HIGH, COAT, [stone]);
  reveal(pen, stone, 0.02, COAT);
  for (const s of [-1, 1]) strip(pen, s * PIERS.x - BEAM.half, 0, s * PIERS.x + BEAM.half, HIGH - 0.4, COAT, COAT + 0.07, 'zyY');
  base(pen, [ROOM.south, -2.34, 2.34, WALL_X], COAT);
}

/** A partition on one of the map's lines, its room side and its back, with doorways cased in dark wood. */
function partition(pen: Pen, line: number, faces: 'north' | 'south', from: number, to: number, doors: readonly (readonly [from: number, to: number, head: number])[]): void {
  const ways = doors.map(([a, b, h]) => square(a, b, 0, h));
  pen.at(wallAt(line, 0, faces)).use(BLUE_GREY);
  field(pen, from, 0, to, HIGH, COAT, ways);
  pen.use(DARK_WOOD);
  for (const [a, b, h] of doors) casing(pen, a, b, h, 0.15, COAT, 0.05, COAT - THICK);
  base(pen, [from, ...doors.flatMap(([a, b]) => [a - 0.15, b + 0.15]), to], COAT);
  // Its back, seen from behind.
  pen.at(wallAt(line, 0, faces === 'north' ? 'south' : 'north')).use(WHITE);
  field(pen, -to, 0, -from, HIGH, THICK - COAT, [...doors].reverse().map(([a, b, h]) => square(-b, -a, 0, h)));
}

function sides(pen: Pen): void {
  const [z0, z1] = [SIDE_WAY_Z - CLEAR / 2, SIDE_WAY_Z + CLEAR / 2];
  const arm = [-EAST + 0.3, -ARM_Z - 0.15, 2.9] as const;
  partition(pen, ROOM.south, 'north', -ROOM.east, -ROOM.west, [arm, [78.28, 80, DOOR]]);
  partition(pen, ROOM.north, 'south', ROOM.alcove, ROOM.east, [[-arm[1], -arm[0], 2.9]]);
  // The stair block's side toward the alcove, and the alcove's own wall round the way on into gallery 500.
  pen.at(wallAt(0, ROOM.alcove, 'west')).use(BLUE_GREY);
  field(pen, -WALL_X, 0, -ROOM.north, HIGH, 0);
  base(pen, [-WALL_X, -ROOM.north], 0);
  pen.at(wallAt(WALL_X, 0, 'south')).use(BLUE_GREY);
  field(pen, ROOM.west, 0, ROOM.alcove, HIGH, COAT, [square(z0, z1, 0, 2.95)]);
  pen.use(DARK_WOOD);
  casing(pen, z0, z1, 2.95, 0.15, COAT, 0.05, -0.02);
  base(pen, [ROOM.west, z0 - 0.15, z1 + 0.15, ROOM.alcove], COAT);
  // What lies behind the south partition: the way to its door in the side wall, and the arms along the 1880 front.
  pen.at(wallAt(-WALL_X, 0, 'north')).use(WHITE);
  field(pen, 77, 0, -WEST, HIGH, COAT, [square(-z1, -z0, 0, 2.95)]);
  pen.at(wallAt(0, -77, 'west')).use(WHITE);
  field(pen, -ROOM.south + THICK - COAT, 0, WALL_X, HIGH, 0);
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [ROOM.north + THICK - COAT, WALL_X] : [-WALL_X, ROOM.south - THICK + COAT];
    pen.at(wallAt(0, ARM_Z, 'east')).use(WHITE);
    field(pen, a, 0, b, HIGH, 0);
    pen.at(wallAt(s * WALL_X, 0, s > 0 ? 'south' : 'north'));
    field(pen, s > 0 ? ARM_Z : -EAST, 0, s > 0 ? EAST : -ARM_Z, HIGH, COAT);
  }
}

function pier(pen: Pen, x: number): void {
  const { z, half, collar, upper } = PIERS;
  pen.at(null).use(BLACK_MARBLE).box(x - half - 0.035, FLOOR, z - half - 0.035, x + half + 0.035, FLOOR + 0.29, z + half + 0.035, 'y');
  pen.use(BLUE_GREY).box(x - half, FLOOR + 0.29, z - half, x + half, FLOOR + collar + 0.1, z + half, 'yY');
  pen.run([[x - half, z + half], [x + half, z + half], [x + half, z - half], [x - half, z - half]], FLOOR + collar, PIER_COLLAR, true);
  pen.box(x - half, FLOOR + collar + 0.5, z - half, x + half, FLOOR + collar + 0.65, z + half, 'y');
  // Up to the underside of the beams, which are as wide as it is.
  pen.box(x - upper, FLOOR + collar + 0.65, z - upper, x + upper, FLOOR + HIGH - BEAM.drop, z + upper, 'yY');
}

function ceiling(pen: Pen): void {
  pen.at(null).use(WHITE);
  const y = FLOOR + HIGH;
  pen.face([[-WALL_X, y, WEST], [WALL_X, y, WEST], [WALL_X, y, EAST], [-WALL_X, y, EAST]]);
  const { half, drop } = BEAM;
  const beam = (x0: number, z0: number, x1: number, z1: number): void => {
    pen.box(x0, y - drop, z0, x1, y, z1, 'Y');
    const [ex, ez] = x1 - x0 > z1 - z0 ? [0, 0.12] : [0.12, 0];
    pen.box(x0 - ex, y - drop * 0.42, z0 - ez, x1 + ex, y, z1 + ez, 'Y');
  };
  for (const s of [-1, 1]) beam(s * PIERS.x - half, ROOM.west, s * PIERS.x + half, ROOM.east);
  beam(ROOM.south + COAT, PIERS.z - half, WALL_X - COAT, PIERS.z + half);
  const [s, n, w, e] = [ROOM.south + COAT, ROOM.north - COAT, ROOM.west, ROOM.east];
  pen.run([[s, w], [WALL_X - COAT, w], [WALL_X - COAT, ROOM.alcove], [n, ROOM.alcove], [n, e], [s, e]], y, CORNICE, true);
}

/** The fabric of gallery 304. */
export function gallery304(pen: Pen): void {
  eastWall(pen);
  westWall(pen);
  sides(pen);
  for (const s of [-1, 1]) pier(pen, s * PIERS.x);
  ceiling(pen);
  pen.at(null);
}
