/**
 * The Robert and Renée Belfer Court, galleries 150 to 152: the three open bays between the Great Hall's south doors and gallery 153. The Hunt wing builds the bare
 * walls and slabs (../hunt/galleries.ts); this lines them: flags as in 153, taupe walls over a stone skirting, cased doors, and a panelled ceiling with its tracks.
 * The walls' colour is read from a photograph (docs/research/interior-images.md #119); the ceiling and the casings are a choice: no photograph of these rooms found looks up.
 */
import { Vector3 } from 'three';

import { HALL_END_WALL_X, HALL_X, PARTITION_T, WING_DOORS_SOUTH } from '../hunt/dims.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { spotlight } from './roman-ambulatory.js';
import { TONE } from './roman-paint.js';
import type { Painted } from './roman-paint.js';

/** The room between its walls' faces, and the undersides of the slab over it. */
const SOUTH = -45.6 + PARTITION_T / 2;
const NORTH = -HALL_END_WALL_X;
const WEST = -32.05;
const EAST = -3.2;
const TOP = 10.52;
/** The two lines between the bays (the floor map), and how far south the wall stubs reach. */
const LINES = [-21.6, -13.65] as const;
const STUB = -41.96;
/** A face's lining, thinner than any object stands off a wall. */
const SKIN = 0.012;

/** An opening in a wall: its two sides along the wall and its head's height. */
type Gap = readonly [from: number, to: number, head: number];
const HEAD = MAIN_FLOOR_Y + 3.2;
const SOUTH_GAPS: readonly Gap[] = [...WING_DOORS_SOUTH].sort((a, b) => a[0] - b[0]).map(([a, b]) => [a, b, b - a > 2.5 ? MAIN_FLOOR_Y + 5.4 : HEAD]);
/** The hall's five south doors (../hunt/walls.ts). */
const NORTH_GAPS: readonly Gap[] = ([[-30.1, 0.9, 4], [-22.45, 1, 4.6], [-18.15, 1.3, 5.2], [-13.85, 1, 4.6], [-6.2, 0.9, 4]] as const).map(([z, half, high]) => [z - half, z + half, MAIN_FLOOR_Y + high]);

/** A door casing's width on the wall. */
const CASING = 0.15;

/**
 * Lines a wall that runs along z: its face at `x`, looking to `side`, from `z0` to `z1`, round its gaps; each gap is cased. The lining and the skirting stop at the
 * casings: one part standing inside another as tall as a person would be read as open there (../closure.test.ts).
 */
function lineAlongZ(into: Painted, x: number, side: number, z0: number, z1: number, gaps: readonly Gap[]): void {
  const slab = (a: number, b: number, low: number): void => { into.box(TONE.taupe, 'plaster', x, low, a, x + side * SKIN, TOP, b); };
  const casing = (a: number, b: number, low: number, high: number, proud: number): void => { into.box(TONE.limestone, 'limestone', x, low, a, x + side * proud, high, b); };
  let from = z0;
  for (const [a, b, head] of [...gaps, [z1 + CASING, z1 + CASING, TOP] as const]) {
    const [near, far] = [a - CASING, b + CASING];
    if (near - from > 0.02) {
      slab(from, near, MAIN_FLOOR_Y);
      into.box(TONE.skirting, 'limestone', x, MAIN_FLOOR_Y, from, x + side * 0.03, MAIN_FLOOR_Y + 0.17, near);
    }
    if (head < TOP - 0.05) {
      slab(near, far, head + CASING);
      casing(near, a, MAIN_FLOOR_Y, head, 0.05);
      casing(b, far, MAIN_FLOOR_Y, head, 0.05);
      casing(near, far, head, head + CASING, 0.05);
      casing(near - 0.05, far + 0.05, head + CASING, head + CASING + 0.05, 0.09);
    }
    from = far;
  }
}

/** Lines a wall that runs along x: its face at `z`, looking to `side`, from `x0` to `x1` and up to `top`. */
function lineAlongX(into: Painted, z: number, side: number, x0: number, x1: number, top = TOP): void {
  into.box(TONE.taupe, 'plaster', x0, MAIN_FLOOR_Y, z, x1, top, z + side * SKIN);
  into.box(TONE.skirting, 'limestone', x0, MAIN_FLOOR_Y, z, x1, MAIN_FLOOR_Y + 0.17, z + side * 0.03);
}

function walls(into: Painted): void {
  // The south partition is open to the slab over each door: close it down to the door's head.
  for (const [a, b, head] of SOUTH_GAPS) into.box(TONE.taupe, 'plaster', SOUTH - PARTITION_T, head, a, SOUTH, TOP, b);
  // The range behind the hall is one open space in the model; the map ends the room here.
  into.box(TONE.taupe, 'plaster', SOUTH - PARTITION_T, MAIN_FLOOR_Y, WEST - 0.35, -HALL_X, TOP, WEST);
  const edges = [WEST, ...LINES.flatMap((z) => [z - PARTITION_T / 2, z + PARTITION_T / 2]), EAST];
  for (let i = 0; i < edges.length; i += 2) {
    const [a = 0, b = 0] = [edges[i], edges[i + 1]];
    lineAlongZ(into, SOUTH, 1, a, b, SOUTH_GAPS.filter(([from]) => from > a && from < b));
  }
  lineAlongZ(into, NORTH, -1, WEST, EAST, NORTH_GAPS);
  lineAlongX(into, WEST, 1, SOUTH, NORTH);
  lineAlongX(into, EAST, -1, SOUTH, NORTH);
  for (const z of LINES) {
    // The stub's end is a pilaster under the beam, and the lining stops at both.
    for (const s of [-1, 1]) lineAlongX(into, z + (s * PARTITION_T) / 2, s, SOUTH, STUB - 0.42, BEAM);
    into.box(TONE.limestone, 'limestone', STUB - 0.42, MAIN_FLOOR_Y, z - 0.25, STUB + 0.05, BEAM - 0.14, z + 0.25);
    into.box(TONE.limestone, 'limestone', STUB - 0.48, BEAM - 0.14, z - 0.31, STUB + 0.11, BEAM, z + 0.31);
  }
}

/** The underside of the beams between the bays, over the hall's doors. */
const BEAM = 9.5;
const RIBS = { half: 0.22, deep: 0.3 } as const;

function ceiling(into: Painted): void {
  const low = TOP - RIBS.deep;
  into.box(TONE.ceilingWhite, 'plaster', SOUTH, TOP - 0.02, WEST, NORTH, TOP, EAST);
  const box = (x0: number, z0: number, x1: number, z1: number, y0 = low): void => { into.box(TONE.ceilingWhite, 'plaster', x0, y0, z0, x1, TOP - 0.02, z1); };
  const bays = [[WEST, LINES[0]], [LINES[0], LINES[1]], [LINES[1], EAST]] as const;
  for (const z of LINES) box(SOUTH, z - 0.3, NORTH, z + 0.3, BEAM);
  const middle = (SOUTH + NORTH) / 2;
  for (const [a, b] of bays) {
    const [z0, z1] = [a === WEST ? a : a + 0.3, b === EAST ? b : b - 0.3];
    const cross = (z0 + z1) / 2;
    const [w, e] = [z0 + 0.35, z1 - 0.35];
    box(SOUTH, z0, NORTH, w);
    box(SOUTH, e, NORTH, z1);
    box(SOUTH, w, SOUTH + 0.35, e);
    box(NORTH - 0.35, w, NORTH, e);
    box(SOUTH + 0.35, cross - RIBS.half, NORTH - 0.35, cross + RIBS.half);
    for (const [p, q] of [[w, cross - RIBS.half], [cross + RIBS.half, e]] as const) {
      box(middle - RIBS.half, p, middle + RIBS.half, q);
      // A track down the middle of each row of panels, just under the ribs, with its lamps turned to the walls and to the works on the floor.
      const z = (p + q) / 2;
      into.box(TONE.shadowGap, 'metal', SOUTH + 0.6, low - 0.03, z - 0.02, NORTH - 0.6, low, z + 0.02);
      for (let i = 0; i < 6; i += 1) {
        const x = SOUTH + 2.1 + i * 1.92;
        spotlight(into, new Vector3(x, low - 0.01, z), new Vector3(i % 2 === 0 ? 0.35 : -0.35, -1, z < cross ? -0.55 : 0.55).normalize());
      }
    }
  }
}

/** The flags, over the slab and through the doors to the hall's own floor and to 153's. */
function paving(into: Painted): void {
  const [low, high] = [MAIN_FLOOR_Y - 0.01, MAIN_FLOOR_Y + 0.012];
  into.box(TONE.paving, 'paving', SOUTH, low, WEST, NORTH, high, EAST);
  for (const [a, b] of NORTH_GAPS) into.box(TONE.paving, 'paving', NORTH, low, a, -HALL_X - 0.01, high, b);
}

export function belfer(into: Painted): void {
  paving(into);
  walls(into);
  ceiling(into);
}
