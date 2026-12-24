/**
 * What the Great Hall's outer walls (./walls.ts, one plain shell inside and out) wear toward the hall: under the balcony terracotta up to a moulded band and tan
 * over it, in the rooms beside the entrance and the stair and across both ends (P1 shows it through the openings at the left, P2 across the north end), with the
 * mouldings and the ends' three ways out of ./hall-ways.ts; the hall's own limestone beside the entrance; and plaster round the balcony's four corners up to their
 * vaults. The walls between those rooms are in ./hall-cross.ts, the balcony's others in ./hall-outer.ts and ./hall-ends.ts. The skins are 2 cm thick and stand 2 mm off
 * the shell.
 *
 * Every wall is drawn on a frame of its own: x to the right as one faces it, y from the main floor, z = 0 the shell's face and +z into the hall.
 */
import type * as THREE from 'three';

import type { MeshBuilder, V2, V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { ARCH_INNER_SPAN, ARCH_SPRING_Y, BAY_X, END_UPPER_WAYS, HALL_WEST_Z, HALL_X, MAIN, NAVE_MID_Z, PIER_X, SECOND, SLAB, WALL_BACK_Z } from './dims.js';
import { arc, plate } from './hall-build.js';
import { crossCrownInto, crossSlateInto, crossStoneInto, crossTanInto, crossTerracottaInto, crossTrimInto, footInto } from './hall-cross.js';
import { CROSS, IMPOST_TOP, NAVE_HALF, PIER } from './hall-dims.js';
import { BAND, BAND_AT, BASE, CROWN, revealsInto, roundTheWays, soffitsInto, WAYS } from './hall-ways.js';
import { at } from './shapes.js';

/** A door through the shell, standing on the storey's floor, in the wall's own x. */
interface Door {
  readonly x: number;
  readonly w: number;
  readonly h: number;
}
type Span = readonly [x0: number, x1: number];

/** One outer wall: its frame, and for each storey the doors and the lengths that are plastered. */
interface Wall {
  readonly frame: THREE.Matrix4;
  readonly doors: readonly Door[];
  readonly aisle: readonly Span[];
  readonly upperDoors: readonly Door[];
  readonly balcony: readonly Span[];
  /** A pair of painted leaves, shut. */
  readonly shut?: Door;
  /** On the end walls, the side of the frame's x that lies east. */
  readonly end?: 1 | -1;
}

const both = (spans: readonly Span[]): Span[] => [...spans, ...spans.map(([a, b]): Span => [-b, -a])];
/** The end walls' skins run from the long walls' skins to the long walls' skins, from the hall's middle west and east; those run on behind their ends. */
const END = { west: NAVE_MID_Z - HALL_WEST_Z - 0.0205, east: WALL_BACK_Z - NAVE_MID_Z - 0.0205 } as const;
const LONG_HALF = HALL_X - 0.002;
/** The rooms along the long walls: beside the entrance and the stair, and at the north the corners behind the last piers. In the middle the walls are stone. */
const ROOM: Span = [PIER_X[2] + CROSS.half - 0.01, PIER_X[3] - CROSS.half + 0.01];
const END_PART: Span = [PIER_X[3] + CROSS.north - 0.01, LONG_HALF];
const STONE_TO = PIER_X[2] - CROSS.half + 0.01;
/** The flat stone frame beside the facade's great windows, as wide as the moulding round their heads (./hall-outer.ts). */
const WINDOW_FRAME = 0.4;
const WINDOW: Span = [BAY_X[2] - ARCH_INNER_SPAN / 2, BAY_X[2] + ARCH_INNER_SPAN / 2];

const LOFT = SECOND - MAIN;
const CEILING = SECOND - SLAB - MAIN;
/** Where the vaults of the balcony's corners spring (./hall-vaults.ts), and a corner's part of the long walls: from the last passage to the end wall. */
const CORNER_HEAD = IMPOST_TOP - MAIN;
const CORNER: Span = [PIER_X[3] + PIER.nave - 0.05, LONG_HALF];

/** The west wall's doors on the main floor (./walls.ts). */
const WEST_DOORS: readonly Door[] = [{ x: -16, w: 2, h: 4.4 }, { x: 16, w: 2, h: 4.4 }];
/** The one that the floor map has in the north-west corner. The model keeps it shut: its room behind is not built toward here. */
const CORNER_DOOR: Door = { x: 28.26, w: 1.72, h: 2.75 };
/** The south end is as wide as the walls that close its corners leave it. */
const SOUTH_HALF = NAVE_HALF + CROSS.corner;

const ends = ([-1, 1] as const).map((s): Wall => {
  const [left, right] = s > 0 ? [-END.west, END.east] : [-END.east, END.west];
  return {
    frame: at(s * HALL_X, MAIN, NAVE_MID_Z, (-s * Math.PI) / 2),
    doors: WAYS,
    aisle: [s > 0 ? [left, right] : [-SOUTH_HALF, SOUTH_HALF]],
    upperDoors: END_UPPER_WAYS.map(({ z, half, head }) => ({ x: s * (z - NAVE_MID_Z), w: 2 * half, h: head })),
    // From the lintel beside the end bay outward.
    balcony: [[left, -NAVE_HALF - PIER.depth], [NAVE_HALF + PIER.depth, right]],
    end: s,
  };
});
const west: Wall = {
  frame: at(0, MAIN, HALL_WEST_Z),
  doors: [...WEST_DOORS, CORNER_DOOR],
  shut: CORNER_DOOR,
  aisle: [...both([ROOM]), END_PART],
  upperDoors: [],
  balcony: both([CORNER]),
};
const east: Wall = {
  frame: at(0, MAIN, WALL_BACK_Z, Math.PI),
  doors: [],
  aisle: [...both([[ROOM[0], WINDOW[0] - WINDOW_FRAME + 0.05], [WINDOW[1] + WINDOW_FRAME - 0.05, ROOM[1]]]), [-END_PART[1], -END_PART[0]]],
  upperDoors: [],
  balcony: both([CORNER]),
};
const WALLS: readonly Wall[] = [...ends, west, east];

const within = (doors: readonly Door[], [x0, x1]: Span): Door[] => doors.filter(({ x, w }) => x - w / 2 > x0 && x + w / 2 < x1).sort((p, q) => p.x - q.x);

/** The skins stop this far short of a doorway, behind its casing. */
const BEHIND = 0.03;
/**
 * A skin over `span` from y0 to y1, open round the doors that stand on y0. A plate cannot have a hole that touches its foot, so they are notches in it, and
 * a door that reaches its top cuts it in two.
 */
function skin(b: MeshBuilder, span: Span, y0: number, y1: number, doors: readonly Door[]): void {
  const full = within(doors, span).find(({ h }) => y0 + h >= y1 - 0.01);
  if (full !== undefined) {
    skin(b, [span[0], full.x - full.w / 2 - BEHIND], y0, y1, doors);
    skin(b, [full.x + full.w / 2 + BEHIND, span[1]], y0, y1, doors);
    return;
  }
  const foot = within(doors, span).flatMap(({ x, w, h }): V2[] => {
    const [out, top] = [w / 2 + BEHIND, y0 + h + BEHIND];
    return [[x - out, y0], [x - out, top], [x + out, top], [x + out, y0]];
  });
  plate(b, [[span[0], y0], ...foot, [span[1], y0], [span[1], y1], [span[0], y1]], [], 0.002, 0.02);
}

/** An end wall's plaster in a corner of the balcony, whose vault runs up to it: round the door, and up to the vault's half circle. */
function gable(b: MeshBuilder, [x0, x1]: Span, doors: readonly Door[]): void {
  const mid = (x0 + x1) / 2;
  const r = (x1 - x0) / 2;
  const foot = within(doors, [x0, x1]).flatMap(({ x, w, h }): V2[] => [[x - w / 2 - BEHIND, LOFT], [x - w / 2 - BEHIND, LOFT + h + BEHIND], [x + w / 2 + BEHIND, LOFT + h + BEHIND], [x + w / 2 + BEHIND, LOFT]]);
  plate(b, [[x0, LOFT], ...foot, [x1, LOFT], ...arc(mid, CORNER_HEAD, r, r, 0, Math.PI, 16)], [], 0.002, 0.02);
}

const along = ([x0, x1]: Span): V3[] => [[x0, 0, 0], [x1, 0, 0]];
/** What is left of a span between the casings of the doors in it. */
function between(span: Span, doors: readonly Door[]): Span[] {
  const edges = [span[0], ...within(doors, span).flatMap(({ x, w }) => [x - w / 2 - 0.25, x + w / 2 + 0.25]), span[1]];
  return Array.from({ length: edges.length / 2 }, (_, k): Span => [edges[2 * k] ?? 0, edges[2 * k + 1] ?? 0]).filter(([x0, x1]) => x1 - x0 > 0.05);
}

/** Runs `draw` for every wall and turns what it built into the wall's place. */
function eachWall(b: MeshBuilder, draw: (wall: Wall) => void): void {
  for (const wall of WALLS) {
    const mark = b.vertexCount;
    draw(wall);
    b.transform(mark, wall.frame);
  }
}

/** At its east end a wall of the ends meets the end of the wing's front wall (./walls.ts), 10 cm wide and 3 cm proud of the shell: a strip of skin over that. */
function overWing(b: MeshBuilder, s: number, y0: number, y1: number): void {
  const [x0, x1] = [s * (END.east - 0.092), s * END.east].sort((p, q) => p - q);
  b.box([x0 ?? 0, y0, 0.028], [x1 ?? 0, y1, 0.042], ['-z', s > 0 ? '+x' : '-x']);
}

/** The two leaves of a shut door, each with two raised fields, in the paint of the wall; `slateInto` darkens the gap between them. */
function leavesInto(b: MeshBuilder, { x, w, h }: Door): void {
  for (const s of [-1, 1]) {
    const box = (from: number, to: number, y0: number, y1: number, z0: number, z1: number): void => {
      const [x0, x1] = [x + s * from, x + s * to].sort((p, q) => p - q);
      b.box([x0 ?? 0, y0, z0], [x1 ?? 0, y1, z1], ['-z']);
    };
    box(0.003, w / 2 + 0.02, 0.008, h + 0.02, 0.002, 0.012);
    for (const [y0, y1] of [[0.2, 0.95], [1.15, h - 0.16]] as const) box(0.12, w / 2 - 0.12, y0, y1, 0.012, 0.024);
  }
}

/** The terracotta under the band, and in the ends' ways out. */
export function terracottaInto(b: MeshBuilder): void {
  const top = BAND_AT.foot + 0.03;
  eachWall(b, ({ aisle, doors, shut, end }) => {
    for (const span of aisle) skin(b, span, 0, top, doors);
    if (shut !== undefined) leavesInto(b, shut);
    if (end === undefined) return;
    if (end > 0) overWing(b, end, 0, top);
    revealsInto(b);
  });
  crossTerracottaInto(b);
}

/** The tan wall over the band, the band itself, and the cornice. */
export function tanInto(b: MeshBuilder): void {
  eachWall(b, ({ aisle, end }) => {
    for (const span of aisle) {
      skin(b, span, BAND_AT.top, CEILING + 0.01, []);
      sweepInto(b, CROWN, [[span[0], 0, 0], [span[1], 0, 0]]);
      for (const run of end === undefined ? [along(span)] : roundTheWays(...span)) sweepInto(b, BAND, run);
    }
    if (end === undefined) return;
    if (end > 0) overWing(b, end, BAND_AT.top, CEILING + 0.01);
    soffitsInto(b);
  });
  crossTanInto(b);
}

/** The dark foot of the painted walls, between the doors' casings and round the ways out. */
export function slateInto(b: MeshBuilder): void {
  eachWall(b, ({ aisle, doors, shut, end }) => {
    for (const span of aisle) for (const run of end === undefined ? between(span, doors).map(along) : roundTheWays(...span)) sweepInto(b, BASE, run);
    if (shut !== undefined) b.box([shut.x - 0.01, 0, -0.01], [shut.x + 0.01, shut.h + 0.02, 0.002], ['-z']);
  });
  crossSlateInto(b);
}

/** Plaster round the balcony's corners. */
export function cornersInto(b: MeshBuilder): void {
  eachWall(b, ({ balcony, upperDoors, end }) => {
    for (const span of balcony) {
      if (end === undefined) skin(b, span, LOFT, CORNER_HEAD + 0.01, []);
      else gable(b, span, upperDoors);
    }
    if (end !== undefined) overWing(b, end, LOFT, CORNER_HEAD);
  });
}

/** The walls beside the entrance, from its frame to the walls between the rooms. */
const BESIDE = both([[ARCH_INNER_SPAN / 2 + WINDOW_FRAME - 0.05, STONE_TO]]);
/** Coursed stone beside the entrance and round the two middle bays. */
export function stoneInto(b: MeshBuilder): void {
  const mark = b.vertexCount;
  for (const span of BESIDE) skin(b, span, 0, CEILING + 0.01, []);
  b.transform(mark, east.frame);
  crossStoneInto(b);
}
/** The cornice over that stone. */
export function stoneCrownInto(b: MeshBuilder): void {
  const mark = b.vertexCount;
  for (const span of BESIDE) sweepInto(b, CROWN, along(span));
  b.transform(mark, east.frame);
  crossCrownInto(b);
}

/** The balcony's skirting. */
const SKIRTING = [[-0.02, 0], [0.06, 0], [0.06, 0.34], [0.045, 0.37], [0.045, 0.4], [0.03, 0.42], [-0.02, 0.42]] as const;
const CASING = { points: [[0.26, -0.01], [0.26, 0.06], [0.2, 0.09], [0.17, 0.06], [0.09, 0.05], [0.08, 0.035], [0, 0.03], [0, -0.01]] as readonly V2[], closed: true } as const;

/** Moulded stone: the balcony's skirtings, the doors' casings, the frames beside the windows and what the walls between the rooms have. The ends' ways out have no casings. */
export function liningTrimInto(b: MeshBuilder): void {
  eachWall(b, ({ doors, upperDoors, balcony, end }) => {
    for (const span of balcony) for (const run of between(span, upperDoors)) sweepInto(b, { points: SKIRTING.map(([d, h]): V2 => [d, h + LOFT]), closed: true }, along(run));
    // A casing's path runs up the right side, over the head and down the left, so that its profile's d is out from the opening.
    const casing = ({ x, w, h }: Door, y: number): void => {
      const [r, l] = [x + w / 2, x - w / 2];
      sweepInto(b, CASING, [[r, y, 0], [r, y + h, 0], [l, y + h, 0], [l, y, 0]], { up: [0, 0, 1] });
    };
    if (end === undefined) for (const door of doors) casing(door, 0);
    for (const door of upperDoors) casing(door, LOFT);
  });
  const frames = b.vertexCount;
  for (const x of BAY_X) {
    for (const s of [-1, 1]) {
      const [x0, x1] = [x + (s * ARCH_INNER_SPAN) / 2, x + s * (ARCH_INNER_SPAN / 2 + WINDOW_FRAME)].sort((p, q) => p - q);
      for (const [y0, y1] of [[0, CEILING + 0.01], [LOFT, ARCH_SPRING_Y - MAIN]] as const) b.box([x0 ?? 0, y0, -0.01], [x1 ?? 0, y1, 0.1], ['-z']);
    }
  }
  for (const span of BESIDE) footInto(b, span);
  b.transform(frames, east.frame);
  crossTrimInto(b);
}
