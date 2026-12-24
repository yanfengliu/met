/**
 * Plan of the rooms round the Lehman ring: galleries 950 to 960 and the two corridors, as the floor map draws them (Floor 1, docs/research/interior.md), on
 * the wing's own lines. The rooms along the two cut sides are laid out on two axes of their own: `p` along the ring's wall and `q` out from the court's
 * centre. Every room builds its own walls, so a partition is two rooms' walls back to back, each with the door they share.
 * E: the ceilings' height, 4.45 m, read from no source; the photograph of gallery 956 (interior-images.md #170) shows its walls past 3.2 m and no ceiling.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import { COURT_X, COURT_Z, LEHMAN_INNER, OUTER_RING_THICKNESS } from './lehman-plan.js';
import { PASSAGE, RING_SIDES } from './lehman-ring-plan.js';
import { Run } from './lehman-run.js';
import type { P2 } from './poly.js';

const M = MAIN_FLOOR_Y;
export const ROOM_CEILING_Y = M + 4.45;
/** Floors are laid on the slab. */
export const ROOM_FLOOR_Y = M + 0.012;
const S = Math.SQRT1_2;
const LINING = 0.03;
const HALF = 0.2;

export type RoomId = '950' | '951' | '952' | '953' | '954' | '955' | '956' | '957' | '958' | '959' | '960' | 'corridor-n' | 'corridor-s';

/** One wall of a room, its front into the room and its body `depth` behind it; `key` names what lies beyond it. */
export interface Side {
  readonly key: string;
  readonly run: Run;
  readonly depth: number;
  /** How far a moulding's ends move in for each metre it stands out of the wall, at the run's start and end. */
  readonly cut: readonly [number, number];
}

export interface Room {
  readonly id: RoomId;
  /** Corners of the room's faces, in order. */
  readonly outline: readonly P2[];
  readonly sides: readonly Side[];
}

/** A door between two rooms: its jambs on the floor map and its clear height. */
export interface Door {
  readonly a: P2;
  readonly b: P2;
  readonly height: number;
}

const HEIGHT = 2.75;
export const DOORS: readonly Door[] = (
  [
    [[-4.44, -170.58], [-5.66, -171.85]],
    [[-10.89, -168.95], [-9.67, -167.68]],
    [[-14.07, -163.29], [-15.29, -164.56]],
    [[-19.93, -159.91], [-21.1, -161.08]],
    [[-23.45, -154.89], [-25.27, -154.89]],
    [[-20.79, -148.84], [-20.79, -150.61]],
    [[-19.13, -154.89], [-20.43, -154.89]],
    [[4.29, -170.64], [5.55, -171.86]],
    [[9.37, -165.68], [10.63, -166.9]],
    [[14.39, -162.91], [15.59, -164.22]],
    [[19.52, -157.85], [20.72, -159.17]],
    [[21.22, -153.55], [23.04, -153.55]],
    [[20.7, -149.7], [20.7, -151.37]],
  ] as const
).map(([a, b]) => ({ a, b, height: HEIGHT }));

/** The passages from the ring, as openings the rooms behind it share. */
const PASSAGES: readonly Door[] = [
  { a: [PASSAGE.west / 2, RING_SIDES.west.a[1]], b: [-PASSAGE.west / 2, RING_SIDES.west.a[1]], height: PASSAGE.height },
  ...[RING_SIDES.north.a[0], RING_SIDES.south.a[0]].map((x) => ({ a: [x, PASSAGE.side[0]] as const, b: [x, PASSAGE.side[1]] as const, height: PASSAGE.height })),
];

/** A room from its corners in order, each with what lies beyond the wall that starts there and that wall's depth. */
function room(id: RoomId, corners: readonly (readonly [P2, string, number])[]): Room {
  const area = corners.reduce((sum, [p], i) => {
    const [q] = corners[(i + 1) % corners.length] ?? [p];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0);
  // Counter-clockwise, a wall's front is on its left, toward the room.
  const n = corners.length;
  const walls = corners.map(([p, key, depth], i) => {
    const [q] = corners[(i + 1) % n] ?? [p];
    return area > 0 ? { a: p, b: q, key, depth } : { a: q, b: p, key, depth };
  });
  if (area < 0) walls.reverse();
  const turn = (i: number, j: number): number => {
    const [u, v] = [walls[(i + n) % n], walls[(j + n) % n]];
    if (!u || !v) return 0;
    const [r, t] = [new Run(u.a, u.b), new Run(v.a, v.b)];
    // tan of half the angle the wall turns through at the corner.
    return Math.tan(Math.atan2(r.ux * t.uz - r.uz * t.ux, r.ux * t.ux + r.uz * t.uz) / 2);
  };
  const sides = walls.map((w, i): Side => ({ key: w.key, run: new Run(w.a, w.b), depth: w.depth, cut: [turn(i - 1, i), turn(i, i + 1)] }));
  return { id, outline: sides.map((s) => s.run.a), sides };
}

/** A point of a cut side's own plan; `way` is 1 on the north side and −1 on the south. */
const spot = (way: 1 | -1, p: number, q: number): P2 => [COURT_X + way * (q - p) * S, COURT_Z - (p + q) * S];
/** Where a line of constant p or q on a cut side crosses a line of constant Z (from the court's centre). */
const pAt = (way: 1 | -1, p: number, z: number): P2 => [COURT_X - way * (p / S + z), COURT_Z + z];
const qAt = (way: 1 | -1, q: number, z: number): P2 => [COURT_X + way * (q / S + z), COURT_Z + z];

const ringLine = RING_SIDES.southwest;
/** Faces of the rooms' two long walls: on the ring wall's back, and before the outer wall. */
const Q0 = Math.abs(ringLine.locate([COURT_X, COURT_Z]).d) + OUTER_RING_THICKNESS + LINING;
const outerQ = (i: number, j: number): number => {
  const line = new Run(LEHMAN_INNER[i] ?? [0, 0], LEHMAN_INNER[j] ?? [0, 0]);
  return line.locate([COURT_X, COURT_Z]).d;
};
const Q1 = { south: outerQ(5, 6) - LINING - 0.035, north: outerQ(7, 8) - LINING } as const;

/** Lines of the partitions along the cut sides (the map's walls), as p. */
const SOUTH = { p955: 10.92, p957: 5.144, p958: -1.078, p959: -7.58 } as const;
const NORTH = { p955: 10.914, p954: 3.815, p953: -1.637, p952: -8.814 } as const;

function diagonal(id: RoomId, way: 1 | -1, low: readonly [number, string], high: readonly [number, string], lowDepth: number = HALF): Room {
  const [p0, p1] = [low[0] + HALF, high[0] - HALF];
  const q1 = way < 0 ? Q1.south : Q1.north;
  return room(id, [
    [spot(way, p0, Q0), 'ring', LINING],
    [spot(way, p1, Q0), high[1], HALF],
    [spot(way, p1, q1), 'outer', LINING],
    [spot(way, p0, q1), low[1], lowDepth],
  ]);
}

const RING_W = RING_SIDES.west.a[1] - COURT_Z - OUTER_RING_THICKNESS - LINING;
const WEST_FACE = (LEHMAN_INNER[6]?.[1] ?? 0) + LINING - COURT_Z;
const RING_X = RING_SIDES.north.a[0] + OUTER_RING_THICKNESS + LINING;
const EAST_Z = -147.13;
const N_WALL = 27.77;
const S_WALL = -27.87;

/** Gallery 951's octagon (map: 5.7 m across). */
const OCTAGON = { x: 22.13, z: -156.45, apothem: 2.85 } as const;
/** Its faces stand 0.2 m from 950's wall and 0.1785 m from 952's: each wall takes half, so the two meet inside their doors. */
const THIN = { '950': 0.1, '952': 0.0893 } as const;
function octagon(): Room {
  const r = OCTAGON.apothem / Math.cos(Math.PI / 8);
  const keys = ['north', 'northeast', '950', 'southeast', 'south', '952', 'west', 'northwest'];
  return room('951', keys.map((key, k) => {
    const angle = (k * 45 - 22.5) * (Math.PI / 180);
    return [[OCTAGON.x + r * Math.cos(angle), OCTAGON.z + r * Math.sin(angle)], key, key === '950' || key === '952' ? THIN[key] : 0.15] as const;
  }));
}

export const ROOMS: readonly Room[] = [
  room('950', [[[20.88, EAST_Z], 'corridor-n', 0.18], [[20.88, -153.4], '951', THIN['950']], [[N_WALL, -153.4], 'outer', LINING], [[N_WALL, EAST_Z], 'east', LINING]]),
  octagon(),
  diagonal('952', 1, [NORTH.p952, '951'], [NORTH.p953, '953'], THIN['952']),
  diagonal('953', 1, [NORTH.p953, '952'], [NORTH.p954, '954']),
  diagonal('954', 1, [NORTH.p954, '953'], [NORTH.p955, '955']),
  room('955', [
    [pAt(-1, SOUTH.p955 + HALF, RING_W), 'ring', LINING],
    [pAt(1, NORTH.p955 + HALF, RING_W), '954', HALF],
    [spot(1, NORTH.p955 + HALF, Q1.north), 'northwest', LINING],
    [qAt(1, Q1.north, WEST_FACE), 'outer', LINING],
    [qAt(-1, Q1.south, WEST_FACE), 'southwest', LINING],
    [spot(-1, SOUTH.p955 + HALF, Q1.south), '956', HALF],
  ]),
  diagonal('956', -1, [SOUTH.p957, '957'], [SOUTH.p955, '955']),
  diagonal('957', -1, [SOUTH.p958, '958'], [SOUTH.p957, '956']),
  diagonal('958', -1, [SOUTH.p959, '959'], [SOUTH.p958, '957']),
  room('959', [
    [spot(-1, SOUTH.p959 - HALF, Q0), 'ring', LINING],
    [qAt(-1, Q0, -155.09 - COURT_Z), '960', HALF],
    [[-26.33, -155.09], 'end', LINING],
    [[-26.33, qZ(-26.33)], 'outer', LINING],
    [spot(-1, SOUTH.p959 - HALF, Q1.south), '958', HALF],
  ]),
  room('960', [[[-20.97, EAST_Z - 0.08], 'corridor-s', 0.18], [[-20.97, -154.69], '959', HALF], [[S_WALL, -154.69], 'outer', LINING], [[S_WALL, EAST_Z - 0.08], 'east', LINING]]),
  room('corridor-n', [[[RING_X, EAST_Z], 'ring', LINING], [[RING_X, -153.4], 'end', LINING], [[20.52, -153.4], '950', 0.18], [[20.52, EAST_Z], 'east', LINING]]),
  room('corridor-s', [[[-RING_X, EAST_Z - 0.08], 'ring', LINING], [[-RING_X, -154.69], 'end', LINING], [[-20.61, -154.69], '960', 0.18], [[-20.61, EAST_Z - 0.08], 'east', LINING]]),
];

/** Z of the south cut side's outer face at a world X. */
function qZ(x: number): number {
  return COURT_Z - (Q1.south / S + (x - COURT_X));
}

const BY_ID = new Map(ROOMS.map((r) => [r.id, r]));
export function roomOf(id: RoomId): Room {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`lehman-room-plan.ts: no room ${id}`);
  return found;
}

const MIDDLES = new Map<string, P2>();
/** The middle of the room a wall such as `956/outer` belongs to; null for the ring's and the link's walls, and in the corridors, too narrow to ask further in. */
export function middleOf(wall: string): P2 | null {
  const id = wall.slice(0, wall.indexOf('/'));
  const known = MIDDLES.get(id);
  if (known) return known;
  const room = ROOMS.find((r) => r.id === id);
  if (!room || id.startsWith('corridor')) return null;
  let [area, x, z] = [0, 0, 0];
  room.outline.forEach((p, i) => {
    const q = room.outline[(i + 1) % room.outline.length] ?? p;
    const cross = p[0] * q[1] - q[0] * p[1];
    area += cross;
    x += (p[0] + q[0]) * cross;
    z += (p[1] + q[1]) * cross;
  });
  const middle: P2 = [x / (3 * area), z / (3 * area)];
  MIDDLES.set(id, middle);
  return middle;
}

export function sideOf(id: RoomId, key: string): Side {
  const found = roomOf(id).sides.find((s) => s.key === key);
  if (!found) throw new Error(`lehman-room-plan.ts: gallery ${id} has no wall toward ${key}`);
  return found;
}

const OPENINGS = [...DOORS, ...PASSAGES];
/** The doors in a wall, as stretches of its run. */
export function doorsIn(side: Side): readonly { readonly s0: number; readonly s1: number; readonly y0: number; readonly y1: number }[] {
  const out = [];
  for (const door of OPENINGS) {
    const p = side.run.locate(door.a);
    const q = side.run.locate(door.b);
    const s0 = Math.min(p.s, q.s);
    const s1 = Math.max(p.s, q.s);
    // The door lies in the wall's own body, on its line and between its ends.
    if (Math.max(Math.abs(p.d), Math.abs(q.d)) > OUTER_RING_THICKNESS + 0.1 || Math.abs(p.d - q.d) > 0.1 || s0 < 0.02 || s1 > side.run.length - 0.02) continue;
    out.push({ s0, s1, y0: M, y1: M + door.height });
  }
  return out;
}
