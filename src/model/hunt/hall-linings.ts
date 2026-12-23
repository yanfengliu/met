/**
 * What the Great Hall's outer walls (./walls.ts, one plain shell inside and out) wear toward the hall: terracotta up to a stone moulding and tan plaster
 * over it round the aisles and across both ends (P1 shows it through the openings at the left, P2 across the north end), the hall's own limestone beside
 * the stair and the entrance, and tan plaster along the balcony up to the lunettes. Stone skirtings and casings finish it, and a stone pilaster answers each
 * pier. The skins are 2 cm thick and stand 2 mm off the shell.
 *
 * Every wall is drawn on a frame of its own: x to the right as one faces it, y from the main floor, z = 0 the shell's face and +z into the hall.
 */
import type * as THREE from 'three';

import { ProfilePen, type MeshBuilder, type V2 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { ARCH_INNER_SPAN, ARCH_SPRING_Y, BAY_X, HALL_WEST_Z, HALL_X, MAIN, NAVE_MID_Z, PIER_X, SECOND, SLAB, STAIR_HALF, WALL_BACK_Z } from './dims.js';
import { arc, plate, rectPlan, risen } from './hall-build.js';
import { ARCH_R, COLUMN_TOP, SECOND_ARCH, SPRING, WALL_ARCH_HALF } from './hall-dims.js';
import { BASE_PROFILE } from './hall-piers.js';
import { at } from './shapes.js';
import { STAIR_VAULT_SPRING_Y } from './walls.js';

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
  /** How high the balcony's plaster goes, over the main floor. */
  readonly head: number;
  /** On the end walls, the side of the frame's x that lies east. */
  readonly end?: 1 | -1;
}

const both = (spans: readonly Span[]): Span[] => [...spans, ...spans.map(([a, b]): Span => [-b, -a])];
/** The end walls' skins run from the long walls' skins to the long walls' skins, from the hall's middle west and east; those run on behind their ends. */
const END = { west: NAVE_MID_Z - HALL_WEST_Z - 0.0205, east: WALL_BACK_Z - NAVE_MID_Z - 0.0205 } as const;
const LONG_HALF = HALL_X - 0.002;
/** The pilasters: half their width and how far they stand out. */
const PILASTER = { half: 1, proud: 0.16 } as const;
const PIER_NEAR = PIER_X[2];
/** From behind the pilaster by the centre bay outward the aisles are plastered; inside it the walls are stone. */
const PLASTER_FROM = PIER_NEAR + PILASTER.half - 0.1;
const STONE_TO = PIER_NEAR - PILASTER.half + 0.1;
/** The flat stone frame beside the facade's great windows, as wide as the moulding round their heads (./hall-vaults.ts). */
const WINDOW_FRAME = 0.4;
const WINDOW: Span = [BAY_X[2] - ARCH_INNER_SPAN / 2, BAY_X[2] + ARCH_INNER_SPAN / 2];

const LOFT = SECOND - MAIN;
/** The terracotta stops at a moulding here, over the main floor, where the tallest doors' casings end; the band over it is tan (P2). */
const MOULDING = 5.45;
const CEILING = SECOND - SLAB - MAIN;
/** Just into the ceilings of the balcony's corners (./hall-ends.ts). */
const CORNER_HEAD = SPRING + 2.43 - MAIN;

/** The doors of ./walls.ts: the ends' five on the main floor and two on the balcony, the west wall's pair on each. */
const END_DOORS = [[-18.15, 2.6, 5.2], [-22.45, 2, 4.6], [-13.85, 2, 4.6], [-30.1, 1.8, 4], [-6.2, 1.8, 4]] as const;
const END_UPPER_DOORS = [[-30.1, 1.8, 3.6], [-6.2, 1.8, 3.6]] as const;
const WEST_DOORS: readonly Door[] = [{ x: -16, w: 2, h: 4.4 }, { x: 16, w: 2, h: 4.4 }];
const WEST_UPPER_DOORS: readonly Door[] = [{ x: -16, w: 2, h: 3.8 }, { x: 16, w: 2, h: 3.8 }];

const ends = ([-1, 1] as const).map((s): Wall => {
  const local = (doors: readonly (readonly [number, number, number])[]): Door[] => doors.map(([z, w, h]) => ({ x: s * (z - NAVE_MID_Z), w, h }));
  const [left, right] = s > 0 ? [-END.west, END.east] : [-END.east, END.west];
  return {
    frame: at(s * HALL_X, MAIN, NAVE_MID_Z, (-s * Math.PI) / 2),
    doors: local(END_DOORS),
    aisle: [[left, right]],
    upperDoors: local(END_UPPER_DOORS),
    // From behind the cases on the balcony outward.
    balcony: [[left, -6.8], [6.8, right]],
    head: CORNER_HEAD,
    end: s,
  };
});
const west: Wall = {
  frame: at(0, MAIN, HALL_WEST_Z),
  doors: WEST_DOORS,
  aisle: both([[PLASTER_FROM, LONG_HALF]]),
  upperDoors: WEST_UPPER_DOORS,
  balcony: both([[PLASTER_FROM, LONG_HALF]]),
  head: SPRING + 0.58 - MAIN,
};
const east: Wall = {
  frame: at(0, MAIN, WALL_BACK_Z, Math.PI),
  doors: [],
  aisle: both([[PLASTER_FROM, WINDOW[0] - WINDOW_FRAME + 0.05], [WINDOW[1] + WINDOW_FRAME - 0.05, LONG_HALF]]),
  upperDoors: [],
  balcony: both([[ARCH_INNER_SPAN / 2 + WINDOW_FRAME - 0.05, WINDOW[0] - WINDOW_FRAME + 0.05], [WINDOW[1] + WINDOW_FRAME - 0.05, LONG_HALF]]),
  head: SPRING + 0.58 - MAIN,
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

/** The terracotta under the moulding. */
export function terracottaInto(b: MeshBuilder): void {
  eachWall(b, ({ aisle, doors, end }) => {
    for (const span of aisle) skin(b, span, 0, MOULDING + 0.02, doors);
    if (end !== undefined) overWing(b, end, 0, MOULDING + 0.02);
  });
}

/** Tan plaster over the moulding and along the balcony. */
export function tanInto(b: MeshBuilder): void {
  eachWall(b, ({ aisle, balcony, upperDoors, head, end }) => {
    for (const span of aisle) skin(b, span, MOULDING + 0.2, CEILING + 0.01, []);
    for (const span of balcony) skin(b, span, LOFT, head, upperDoors);
    if (end === undefined) {
      // Past the vaults' masonry the corners have a flat ceiling, higher than the lunettes' foot.
      for (const span of both([[PIER_X[3] + 1.55, LONG_HALF]])) skin(b, span, head, CORNER_HEAD, []);
    } else {
      overWing(b, end, MOULDING + 0.2, CEILING + 0.01);
      overWing(b, end, LOFT, head);
    }
  });
  // Beside the round heads of the facade's windows, up to the lunettes' terracotta.
  const mark = b.vertexCount;
  const [y0, y1] = [SPRING - 0.02 - MAIN, SPRING + 0.58 - MAIN];
  for (const x of BAY_X) {
    for (const s of [-1, 1]) plate(b, ([[4.2, y0], [4.52, y0], [4.52, y1], [4.05, y1]] as const).map(([d, y]): V2 => [x + s * d, y]), [], 0.002, 0.02);
  }
  b.transform(mark, east.frame);
}

/** Coursed stone: beside the stair's opening on both floors, up to the vault, and beside the entrance. */
export function stoneInto(b: MeshBuilder): void {
  const mark = b.vertexCount;
  const foot = SPRING - MAIN;
  // The vault over the balcony closes on this wall: the skin follows its curve from the springing to the opening's edge.
  const [half, rise] = [WALL_ARCH_HALF + 0.07, ARCH_R + 0.07];
  const stop = Math.acos((STAIR_HALF + 0.001) / half);
  // Behind the second arch, whose inner line crosses the opening's edges at angle `t`, the shell's opening is closed up to the stair's own vault.
  const [a, c] = [SECOND_ARCH.inner[0] + 0.02, SECOND_ARCH.inner[1] + 0.03];
  const t = Math.acos(STAIR_HALF / a);
  for (const s of [-1, 1]) {
    const line = [[STAIR_HALF, 0], [STONE_TO, 0], [STONE_TO, CEILING + 0.01], [STAIR_HALF, CEILING + 0.01]] as const;
    const upper = [[STAIR_HALF, LOFT], [PLASTER_FROM, LOFT], [PLASTER_FROM, foot], ...arc(0, foot, half, rise, 0, stop, 9)] as const;
    for (const outline of [line, upper]) plate(b, outline.map(([x, y]): V2 => [s * x, y]), [], 0.002, 0.02);
    // The opening's cheeks, through the shell, a finger up into that closing.
    const [x0, x1] = [s * STAIR_HALF, s * (STAIR_HALF - 0.02)].sort((p, q) => p - q);
    b.box([x0 ?? 0, 0, -1.12], [x1 ?? 0, foot + c * Math.sin(t) + 0.03, 0.02]);
  }
  const [r, vault] = [STAIR_HALF - 0.02, STAIR_VAULT_SPRING_Y - MAIN];
  plate(b, [...arc(0, vault, r, r, 0, Math.PI, 14), [-STAIR_HALF, vault], ...arc(0, foot, a, c, Math.PI - t, t, 20), [STAIR_HALF, vault]], [], -1.12, 0.02);
  b.transform(mark, west.frame);
  const door = b.vertexCount;
  for (const [x0, x1] of both([[ARCH_INNER_SPAN / 2 + WINDOW_FRAME - 0.05, STONE_TO]])) skin(b, [x0, x1], 0, CEILING + 0.01, []);
  b.transform(door, east.frame);
}

const SKIRTING = [[-0.02, 0], [0.06, 0], [0.06, 0.34], [0.045, 0.37], [0.045, 0.4], [0.03, 0.42], [-0.02, 0.42]] as const;
const BAND = new ProfilePen(-0.02, MOULDING).to(0.045, MOULDING).to(0.045, MOULDING + 0.05).cyma(0.075, 0.1, 'recta', 2).to(0.13, MOULDING + 0.19).to(0.13, MOULDING + 0.24).to(-0.02, MOULDING + 0.26).close();
const CASING = { points: [[0.26, -0.01], [0.26, 0.06], [0.2, 0.09], [0.17, 0.06], [0.09, 0.05], [0.08, 0.035], [0, 0.03], [0, -0.01]] as readonly V2[], closed: true } as const;
/** A pilaster's outline as (projection, height over the main floor), capped in line with the columns. */
const POST: readonly V2[] = [
  ...BASE_PROFILE.map(([d, y]): V2 => [d * 0.7, y]), [0, COLUMN_TOP - MAIN - 0.3], [0.03, COLUMN_TOP - MAIN - 0.27], [0.03, COLUMN_TOP - MAIN - 0.2], [0.09, COLUMN_TOP - MAIN - 0.1], [0.09, COLUMN_TOP - MAIN + 0.01],
];

/** Moulded stone: skirtings, the moulding between the two plasters, the doors' casings, the frames beside the windows and the pilasters. */
export function liningTrimInto(b: MeshBuilder): void {
  eachWall(b, ({ aisle, doors, upperDoors, balcony, head }) => {
    const skirt = (span: Span, y: number, open: readonly Door[]): void => {
      let from = span[0];
      const run = (to: number): void => { if (to - from > 0.05) sweepInto(b, { points: SKIRTING.map(([d, h]): V2 => [d, h + y]), closed: true }, [[from, 0, 0], [to, 0, 0]]); };
      for (const { x, w } of within(open, span)) {
        run(x - w / 2 - 0.25);
        from = x + w / 2 + 0.25;
      }
      run(span[1]);
    };
    for (const span of aisle) {
      sweepInto(b, BAND, [[span[0], 0, 0], [span[1], 0, 0]]);
      skirt(span, 0, doors);
    }
    for (const span of balcony) skirt(span, LOFT, upperDoors);
    // A casing's path runs up the right side, over the head and down the left, so that its profile's d is out from the opening. Under the west lunettes'
    // sills there is no room for a head, and the sides run up to the sill.
    const casing = ({ x, w, h }: Door, y: number): void => {
      const [r, l] = [x + w / 2, x - w / 2];
      const up = { up: [0, 0, 1] } as const;
      if (y + h + 0.26 < head) sweepInto(b, CASING, [[r, y, 0], [r, y + h, 0], [l, y + h, 0], [l, y, 0]], up);
      else for (const [a, c] of [[[r, y, 0], [r, head, 0]], [[l, head, 0], [l, y, 0]]] as const) sweepInto(b, CASING, [a, c], up);
    };
    for (const door of doors) casing(door, 0);
    for (const door of upperDoors) casing(door, LOFT);
  });
  const frames = b.vertexCount;
  for (const x of BAY_X) {
    for (const s of [-1, 1]) {
      const [x0, x1] = [x + (s * ARCH_INNER_SPAN) / 2, x + s * (ARCH_INNER_SPAN / 2 + WINDOW_FRAME)].sort((p, q) => p - q);
      for (const [y0, y1] of [[0, CEILING + 0.01], [LOFT, ARCH_SPRING_Y - MAIN]] as const) b.box([x0 ?? 0, y0, -0.01], [x1 ?? 0, y1, 0.1], ['-z']);
    }
  }
  b.transform(frames, east.frame);
  for (const { frame } of [west, east]) {
    const mark = b.vertexCount;
    for (const x of PIER_X) risen(b, rectPlan(x - PILASTER.half, -0.2, x + PILASTER.half, PILASTER.proud), POST);
    b.transform(mark, frame);
  }
}

/** Plaster beams over the aisles, from each pier to its pilaster, up into the slab. */
export function beamsInto(b: MeshBuilder, backs: readonly (readonly [number, number])[]): void {
  for (const [near, far] of backs) {
    const [z0, z1] = [near, far].sort((p, q) => p - q);
    for (const x of PIER_X) b.box([x - PILASTER.half - 0.06, COLUMN_TOP, z0 ?? 0], [x + PILASTER.half + 0.06, SECOND - SLAB + 0.02, z1 ?? 0]);
  }
}
