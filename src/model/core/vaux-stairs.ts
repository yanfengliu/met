/**
 * The west pavilion's two stairs from the main to the second floor, and the plastered walls round them and gallery 521 (floor map: flights at X ±8.7 to ±14.8,
 * Z −133.4 to −130.0, with a lift and closed rooms behind them, and a wall between them and the gallery). exterior-images.md #60 and #61 look at them through
 * the old front's windows: cream plaster on the walls, the flights' undersides and their sides, dark thin handrails, and a warm yellow light
 * (vaux-west-lights.ts). The landing half way up lies behind the windows' stone transoms. How the flights turn is an estimate, and so is the head of the
 * upper one: the gallery floor's rooms close it off, so it ends at a door in a small plastered well of its own. The gallery
 * itself has a white ceiling, walls of a warm grey and a dark brown floor, as #60, #61 and #62 see it through the doorways: beside the front's pale band its wall
 * shows an eighth to a third of the light there and its floor less.
 */
import { Matrix4 } from 'three';

import type { Kit } from '../../build/types.js';
import { frontFitOut, skin } from '../roche-south/lehman-finish.js';
import { FACE, Fit, ON_WALL } from '../roche-south/lehman-fit.js';
import { Run, type Skin, type V3 } from '../roche-south/lehman-run.js';
import type { P2 } from '../roche-south/poly.js';
import { A_HALF, L1, L2, PARTY_WALL, SLAB, VAUX_WEST_PAVILION_WALL_Z } from './constants.js';
import { FLOOR_FINISH } from './gallery-floor.js';
import { VAUX_INNER_WEST_Z } from './layout.js';
import { memo } from './shapes.js';

/** M (#61): golden under its lamps, 1.8 times as much red as green and five to six times as much green as blue. */
const CREAM = skin('paint', '#e8d9a8');
const WHITE = skin('paint', '#e9e5dc');
const GREY = skin('paint', '#8c8377');
const TREAD = skin('paint', '#8d857a');
const RAIL = skin('paint', '#2d2822');
const STEEL = skin('paint', '#6f6c67');
const SATIN = skin('paint', '#bdc6cc');
const SILVER = skin('paint', '#d7dcdc');
const FLOOR = skin('paving', '#64564a');

/** A flight: its risers, its treads' depth, its width and its middle |X|, the lower one's and the upper one's. */
const RISERS = 19;
const TREAD_D = 0.18;
const RISER = (L2 - L1) / (2 * RISERS);
const HALF_WIDE = 0.95;
const [INNER_X, OUTER_X] = [10.2, 12.55] as const;
const HALL_MIDDLE = (INNER_X + OUTER_X) / 2;
/** Z of the lower flight's foot and the upper one's head, and of the landing's edge. */
const FOOT_Z = -130.0;
const LANDING_Z = FOOT_Z - RISERS * TREAD_D;
const LANDING_Y = L1 + RISERS * RISER;
const LANDING_THICK = 0.25;
/** The flight's underside runs this many risers under its nosings. */
const DEEP = 2;
/** How thick the gallery's floor, ceiling and grey lining lie on the building behind them, and the ceiling's underside. */
export const LINING_521 = 0.012;
export const CEILING_521_Y = L2 - SLAB - LINING_521;
const CEILING_Y = L2 - SLAB;
const ALL = FACE.front | FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom;
/** Inner faces of the party walls' plaster, the gallery's side wall under the second floor's edge, the closed block behind the flights and the wall on the axis's west face. */
const LINED_X = A_HALF - PARTY_WALL - 0.03;
const SIDE_WALL = [9.08, 9.2] as const;
const BLOCK = { x: 11.25, z0: FOOT_Z, z1: -127.2 } as const;
/** The well over the upper flight: its wall over the middle of the stair hall, whose lower flight has the gallery's ceiling over it, and its own ceiling. */
export const WELL = { x: 11.0, y: L2 + 3.1 } as const;
/** Half the width of the door to gallery 520 (vaux-shell.ts). */
const DOOR_HALF = 1.15;

/** The lower flight, from the main floor toward −Z up to the landing. */
function flight(fit: Fit): void {
  const at = (x: number, k: number, high: number): V3 => [INNER_X + x, L1 + high * RISER, FOOT_Z - k * TREAD_D];
  /** Its right side and its left as one climbs it. */
  const [a, b] = [HALF_WIDE, -HALF_WIDE];
  const under = (k: number): number => Math.max(0, k - DEEP);
  for (let k = 0; k < RISERS; k++) {
    // Every step asks for the light toward the middle of the stair hall: along its walls the field also hears the gallery's.
    fit.within([HALL_MIDDLE, FOOT_Z - (k + 0.5) * TREAD_D]);
    fit.face([at(b, k, k), at(a, k, k), at(a, k, k + 1), at(b, k, k + 1)], [[b, 0], [a, 0], [a, RISER], [b, RISER]], CREAM);
    fit.face([at(a, k + 1, k + 1), at(b, k + 1, k + 1), at(b, k, k + 1), at(a, k, k + 1)], [[a, TREAD_D], [b, TREAD_D], [b, 0], [a, 0]], TREAD);
    fit.face([at(a, k, under(k)), at(b, k, under(k)), at(b, k + 1, under(k + 1)), at(a, k + 1, under(k + 1))], [[a, 0], [b, 0], [b, 0.2], [a, 0.2]], CREAM);
    const edge: P2[] = [[k, under(k)], [k, k], [k, k + 1], [k + 1, k + 1], [k + 1, under(k + 1)]];
    const place = edge.map(([i, h]): P2 => [i * TREAD_D, h * RISER]);
    fit.face(edge.map(([i, h]) => at(b, i, h)), place, CREAM);
    fit.face([...edge].reverse().map(([i, h]) => at(a, i, h)), [...place].reverse(), CREAM);
  }
  fit.face([at(a, RISERS, RISERS - DEEP), at(b, RISERS, RISERS - DEEP), at(b, RISERS, RISERS), at(a, RISERS, RISERS)], [[a, 0], [b, 0], [b, DEEP * RISER], [a, DEEP * RISER]], CREAM);
  fit.within(null);
  // Two thin rails on both sides, on posts that stand on the treads.
  for (const x of [a - 0.05, b + 0.05]) {
    for (const [over, thick] of [[0.88, 0.045], [0.46, 0.025]] as const) fit.beam(at(x, 0, 1 + over / RISER), at(x, RISERS, RISERS + 1 + over / RISER), thick, thick, RAIL);
    for (const k of [0, 9, RISERS - 1]) {
      const [px, , pz] = at(x, k + 0.5, 0);
      fit.box(new Run([px - 0.015, pz], [px + 0.015, pz]), 0, 0.03, L1 + (k + 1) * RISER, L1 + (k + 1.5) * RISER + 0.88, -0.015, 0.015, RAIL);
    }
  }
}

/** A block of plaster between two X and two Z: `own`, but its face toward the axis and its back, toward the hall, may be grey like the gallery they belong to. */
function block(fit: Fit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, own: Skin, grey = false): void {
  const line = new Run([x1, z1], [x0, z1]);
  const gallery = grey ? FACE.right | FACE.back : 0;
  fit.box(line, 0, line.length, y0, y1, 0, z1 - z0, own, ALL & ~gallery);
  if (grey) fit.box(line, 0, line.length, y0, y1, 0, z1 - z0, GREY, gallery);
}

/** The map places the lifts. Their construction and the two upper doors are estimates within the 20 mm lining. */
const JAMB = 0.086;
const RECESS = 0.003;
const LEAF = 0.007;
const RIM = 0.014;
const BETWEEN = FACE.front | FACE.top | FACE.bottom;

/** Satin steel. Stretch the existing grain vertically and let the edges and foot catch a little less light. */
function liftLeaf(fit: Fit, on: Run, s0: number, s1: number, low: number, high: number): void {
  fit.box(on, s0, s1, low, high, RECESS, LEAF, STEEL, ON_WALL & ~FACE.front);
  const strip = (a: number, b: number, left: number, right: number): void => {
    fit.face([on.at(a, low, LEAF), on.at(b, low, LEAF), on.at(b, high, LEAF), on.at(a, high, LEAF)],
      [[3 * a, 0], [3 * b, 0], [3 * b, 0.23], [3 * a, 0.23]], SATIN, [left + 0.16, right + 0.16, right, left]);
  };
  strip(s0, s0 + 0.09, 0.31, 0.14);
  strip(s0 + 0.09, s1 - 0.12, 0.14, 0.04);
  strip(s1 - 0.12, s1, 0.04, 0.22);
}

/** Two metal buttons in dark bevels on the jamb nearest the flight. */
function callPlate(fit: Fit, on: Run, y: number): void {
  fit.box(on, 0.01, JAMB - 0.01, y + 0.985, y + 1.175, RIM, 0.017, STEEL, ON_WALL);
  const none: P2 = [0, 0];
  for (const h of [1.04, 1.12]) {
    const at = (i: number, radius: number, out: number): V3 => {
      const a = i * Math.PI / 4;
      return on.at(JAMB / 2 + radius * Math.cos(a), y + h + radius * Math.sin(a), out);
    };
    const cap = Array.from({ length: 8 }, (_, i) => {
      const p = at(i, 0.012, 0.02);
      fit.quad(at(i, 0.02, 0.017), at(i + 1, 0.02, 0.017), at(i + 1, 0.012, 0.02), p, RAIL, none, none, none, none);
      return p;
    });
    fit.face(cap, [], SILVER);
  }
}

/** A dark bed behind the meeting edges, a projecting sill and a narrow steel frame. */
function door(fit: Fit, on: Run, y: number, kind: 'lift' | 'landing'): void {
  const w = on.length, head = y + 2.07, top = y + 2.15, sill = y + 0.018;
  fit.box(on, 0, w, y, top, 0, RECESS, RAIL, ON_WALL);
  fit.box(on, 0, w, y, sill, RECESS, 0.02, STEEL, ON_WALL);
  for (const x of [0, w - JAMB]) fit.box(on, x, x + JAMB, sill, top, RECESS, RIM, SILVER, ON_WALL);
  fit.box(on, JAMB, w - JAMB, head, top, RECESS, RIM, SILVER, BETWEEN);
  const edge = JAMB + 0.009;
  if (kind === 'lift') {
    liftLeaf(fit, on, edge, w / 2 - 0.005, sill + 0.006, head - 0.009);
    liftLeaf(fit, on, w / 2 + 0.005, w - edge, sill + 0.006, head - 0.009);
    callPlate(fit, on, y);
  } else {
    fit.box(on, edge, w - edge, sill + 0.006, head - 0.009, RECESS, LEAF, SATIN, ON_WALL);
    for (const h of [0.26, 1.76]) fit.box(on, JAMB, edge, y + h, y + h + 0.105, RECESS, LEAF, SILVER, BETWEEN);
    // A lever fixed to its backplate.
    fit.box(on, w - 0.222, w - 0.16, y + 0.94, y + 1.095, LEAF, 0.012, RAIL, ON_WALL);
    fit.box(on, w - 0.32, w - 0.175, y + 1.035, y + 1.06, 0.012, 0.02, SILVER);
  }
}

/** The upper flight's well over the second floor: its four walls, the ones over the landing and at the flight's head on the slabs' edges, its ceiling and its door. */
function well(fit: Fit): void {
  const [z0, z1] = [LANDING_Z + 0.1, FOOT_Z];
  block(fit, WELL.x, LINED_X, LANDING_Z, z0, CEILING_521_Y, WELL.y, CREAM);
  block(fit, WELL.x, WELL.x + 0.03, z0, z1, CEILING_521_Y, WELL.y, CREAM);
  block(fit, LINED_X, LINED_X + 0.03, LANDING_Z, z1, CEILING_Y, WELL.y, CREAM);
  block(fit, WELL.x, LINED_X, z1, z1 + 0.1, L2 - FLOOR_FINISH, WELL.y, CREAM);
  block(fit, WELL.x + 0.03, LINED_X, z0, z1, WELL.y, WELL.y + LINING_521, WHITE);
  door(fit, new Run([13.2, z1], [11.9, z1]), L2, 'landing');
}

/** Gallery 521's floor and its ceiling, with the passage behind the windows, and the grey face of the wall it shares with gallery 520, whose door is on the axis. */
function gallery(fit: Fit): void {
  const [z0, z1] = [VAUX_INNER_WEST_Z, VAUX_WEST_PAVILION_WALL_Z - 0.2];
  const wide = LINED_X + 0.03;
  fit.plate([[wide, z0], [wide, z1], [-wide, z1], [-wide, z0]], [], L1 - LINING_521, L1, FLOOR, FLOOR, FLOOR);
  const half: readonly P2[] = [[LINED_X, z0], [LINED_X, LANDING_Z], [WELL.x, LANDING_Z], [WELL.x, FOOT_Z], [BLOCK.x, FOOT_Z], [BLOCK.x, z1]];
  fit.plate([...half, ...[...half].reverse().map(([x, z]): P2 => [-x, z])], [], CEILING_521_Y, CEILING_Y, WHITE, WHITE, WHITE);
  const over = new Run([DOOR_HALF, z1], [-DOOR_HALF, z1]);
  fit.box(over, 0, over.length, L1 + 3.2, CEILING_Y, -LINING_521, 0, GREY);
}

/**
 * The lining of the wall with that door, on either side of it: grey in the gallery, and the stair hall's plaster at the stairs' feet. Each is a whole board of
 * its own, for works hang on them, and a work's place is checked against a wall that is a box (galleries/site.ts).
 */
export function linings521(kit: Kit): void {
  const z = VAUX_WEST_PAVILION_WALL_Z - 0.2;
  for (const [x0, x1, own] of [[DOOR_HALF, SIDE_WALL[1], GREY], [SIDE_WALL[1], BLOCK.x, CREAM]] as const) {
    const wide = x1 - x0;
    const board = memo(`vauxLining521:${String(x0)}`, () => {
      const fit = new Fit(24);
      fit.box(new Run([wide / 2, z], [-wide / 2, z]), 0, wide, L1, CEILING_Y, -LINING_521, 0, own);
      return fit.build();
    });
    for (const side of [1, -1]) kit.add(board, frontFitOut, new Matrix4().makeTranslation((side * (x0 + x1)) / 2, 0, 0));
  }
}

/** Gallery 521's finish, and the stair, landing, lift door and plaster north of it, with their mirror image south of it. */
export function westStairs(fit: Fit): void {
  gallery(fit);
  const start = fit.mark;
  flight(fit);
  // The upper flight is the lower one turned round, from the landing back toward +Z.
  fit.again(start, fit.mark, [INNER_X, FOOT_Z], [OUTER_X, LANDING_Z], Math.PI, 0, LANDING_Y - L1);
  block(fit, SIDE_WALL[1], LINED_X, VAUX_INNER_WEST_Z, LANDING_Z, LANDING_Y - LANDING_THICK, LANDING_Y, CREAM);
  block(fit, ...SIDE_WALL, LANDING_Z, FOOT_Z, L1, CEILING_521_Y, CREAM, true);
  block(fit, BLOCK.x, LINED_X, BLOCK.z0, BLOCK.z1, L1, CEILING_Y, CREAM);
  block(fit, LINED_X, LINED_X + 0.03, VAUX_INNER_WEST_Z, BLOCK.z1, L1, CEILING_Y, CREAM);
  well(fit);
  // The lift's door in the closed block's side (map: Z −129.4 to −127.6).
  door(fit, new Run([BLOCK.x, -129.05], [BLOCK.x, -127.95]), L1, 'lift');
  fit.mirrored(start, fit.mark);
}
