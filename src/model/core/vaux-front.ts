/**
 * The Vaux and Mould west front of 1880 (history.md section 2; exterior.md [K7] and section 9), which faced the park and stands today in the Robert Lehman
 * Wing's lobby, open to its whole height under a roof of glass: a base of pale granite, piers of pressed red brick, an impost band across them, five
 * pointed arches 5.8 m apart (vaux-front-head.ts), brick again, and a broad stone cornice. The middle three arches are doorways into gallery 521, the
 * outer two hold windows.
 * Every size was read in exterior-images.md #60, #61 and #62, the first from the court's floor and the others on the main floor, with each picture's camera
 * solved on the arches' own spacing and the floor map; t is a depth in from the brick's face. Behind the main floor's slab the old ground storey stands walled in, seen from nowhere, and is
 * a plain face here.
 */
import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three';

import type { Kit } from '../../build/types.js';
import { sheet } from '../lib/index.js';
import { palette } from '../palette.js';
import { frontFitOut, skin } from '../roche-south/lehman-finish.js';
import { FACE, Fit, type Mark } from '../roche-south/lehman-fit.js';
import { Run, type Skin, type V3 } from '../roche-south/lehman-run.js';
import { METAL } from '../roche-south/lehman-spots.js';
import type { P2 } from '../roche-south/poly.js';
import { A_HALF, COPING_TOP_Y, L1, LG, VAUX_BAY, VAUX_HALL_EAST_Z, VAUX_HALL_WALL, VAUX_HALL_WEST_Z, VAUX_OCULUS, VAUX_OCULUS_Y, VAUX_WEST_WALL, VAUX_WEST_Z } from './constants.js';
import { windowGlass } from './materials.js';
import { FACING, cylinder, memo, placed } from './shapes.js';
import { linings521, westStairs } from './vaux-stairs.js';
import { drawWestLights } from './vaux-west-lights.js';
import { BAY_HALF, BRICK_TOP_Y, Bay, CHAMFER, CLEAR_HALF, FRONT, FRONT_SPRING_Y, HALF, ORDER_T, OUTER_HALF, halfHead, outerEdge, type C } from './vaux-front-head.js';

/** Foot of the walls, on the footings (constants FOOTING_Y + 1.0). */
export const WALL_BASE_Y = LG - 0.3;

/** World X of the front's five arches, the entrance on the axis, 5.8 m apart (constants.ts VAUX_BAY): five in #53, #60 and #64, two either side of the porch in #49 and #65. */
export const FRONT_ARCH_X = [-2, -1, 0, 1, 2].map((k) => k * VAUX_BAY);
/**
 * The arches that open to the main floor as doorways: the middle three, as today (#60, #61, #62; the floor map's doors at X −5.78, 0 and +5.76). The two
 * beside the entrance join the Lehman Wing's main floor to gallery 521 (the owner's call, 2026-11-04: "Open both"); the outer two hold windows.
 */
export const WEST_DOORWAY_X: readonly number[] = [-VAUX_BAY, 0, VAUX_BAY];
const doorway = (x: number): boolean => WEST_DOORWAY_X.includes(x);

/** The front as one faces it from the court, right to left along X: `s` runs from its north end. */
const RUN = new Run([A_HALF, VAUX_WEST_Z], [-A_HALF, VAUX_WEST_Z]);
const LENGTH = 2 * A_HALF;
const WALL = VAUX_WEST_WALL;

/** M: the granite base's top and the joint between its two courses; the impost band's foot; the lintel's foot, and the plaster ceiling behind it. */
const BASE_Y = 5.185;
const BASE_JOINT_Y = 4.54;
const BAND_Y = 9.7;
/** World Y of a doorway's head, the lintel's underside. */
const FRONT_LINTEL_Y = 9.835;
const LINTEL_T = 0.7;
const HEAD_Y = 9.9;
/** M: the chamfer of the jambs' stone ends short of the floor and of the lintel. */
const STOP_LOW_Y = 5.5;
const STOP_HIGH_Y = 9.2;
/** M (#61's window): the apron slopes up from the brick's face to the sill; the lower light, the stone transom with its white sill, the upper light. */
const APRON = { y0: 4.7, y1: 5.12, t: 0.36 } as const;
const LIGHTS = [[5.25, 7.25], [8.03, FRONT_LINTEL_Y]] as const;
const GLASS_T = 0.47;

const PAVING = skin('paving', '#cdc4b1');
const WHITE = skin('paint', '#efece4');
/** Stone whose upright joints stand `apart`, the first at s0, and a level one at y0. */
const jointed = (own: Skin, apart: number): Skin => ({ ...own, seed: apart });

/** A pier's base and band: which stretch of the front, and whether a window's apron stands beside each of its ends. */
interface Pier {
  readonly s0: number;
  readonly s1: number;
  readonly apron: readonly [boolean, boolean];
}

/** The middles of the bays along the run, and whether each is a doorway, from the north. */
const BAYS = [...FRONT_ARCH_X].reverse().map((x) => ({ s: A_HALF - x, door: doorway(x) }));
const PIERS: readonly Pier[] = Array.from({ length: BAYS.length + 1 }, (_, i) => {
  const [before, after] = [BAYS[i - 1], BAYS[i]];
  return { s0: before ? before.s + HALF : 0, s1: after ? after.s - HALF : LENGTH, apron: [before?.door === false, after?.door === false] };
});

const upright = ([, y]: C, along: number): P2 => [along, y - L1];
const level = ([, , t]: C, along: number): P2 => [along, t];
/** On a face across the wall the finish runs on round the corner. */
const jamb = ([, y, t]: C, along: number): P2 => [along - t, y - L1];
/**
 * What the stone within an opening misses of the light the field gives it, as rays traced to it find: a face set back a quarter; a return as much more near the
 * brick's face, which the field, whose steps are wider than the wall, cannot tell from its depth. vaux-front-head.ts has it for the arches.
 */
const SET_BACK = 0.25;
const back = (): number => SET_BACK;
const returned = ([, , t]: C): number => t - ORDER_T;
/** An underside in the wall's depth gets a fifth more than the field says. */
const under = (): number => -0.2;

/** The face of the wall between the arches, up to the springing. */
function piers(fit: Fit): void {
  for (const { s0, s1, apron } of PIERS) {
    const face = (own: Skin, points: readonly P2[], at: (p: P2) => P2): void => {
      fit.face(points.map(([s, y]) => RUN.at(s, y, 0)), points.map(at), own);
    };
    const rect = (own: Skin, y0: number, y1: number, at: (p: P2) => P2): void => { face(own, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], at); };
    // Two courses: the lower one's joint in the middle, the upper one's 0.43 m from each corner (M).
    rect(jointed(FRONT.band, 9), L1, BASE_JOINT_Y, ([s, y]) => [s - (s0 + s1) / 2, y - BASE_JOINT_Y]);
    const own = jointed(FRONT.band, Math.max(1, s1 - s0 - 0.86));
    const sides = (end: 0 | 1): readonly P2[] => (apron[end] ? [[end === 0 ? s0 : s1, APRON.y0]] : []);
    face(own, [[s0, BASE_JOINT_Y], [s1, BASE_JOINT_Y], ...sides(1), [s1, BASE_Y], [s0, BASE_Y], ...sides(0)], ([s, y]) => [s - s0 - 0.43, y - BASE_JOINT_Y]);
    rect(FRONT.brick, BASE_Y, BAND_Y, ([s, y]) => [s, y - L1]);
    // The band's top carries the voussoirs' feet and the brick between them.
    const top: P2[] = [];
    if (s1 < LENGTH) top.push([s1, FRONT_SPRING_Y], [s1 + HALF - OUTER_HALF, FRONT_SPRING_Y]);
    else top.push([s1, FRONT_SPRING_Y]);
    if (s0 > 0 && s1 < LENGTH) top.push([(s0 + s1) / 2, FRONT_SPRING_Y]);
    if (s0 > 0) top.push([s0 - HALF + OUTER_HALF, FRONT_SPRING_Y]);
    top.push([s0, FRONT_SPRING_Y]);
    face(jointed(FRONT.band, 20), [[s0, BAND_Y], [s1, BAND_Y], ...top], ([s, y]) => [s - (s0 + s1) / 2, y - 3]);
  }
}

/** The right half of an opening: the brick's return, the stone jamb with its chamfer, and the plaster behind it. */
function halfOpening(fit: Fit, bay: Bay, s: number, door: boolean): void {
  const foot = door ? L1 : APRON.y0;
  const slope = (APRON.y1 - APRON.y0) / APRON.t;
  const low = door ? L1 : APRON.y0 + slope * ORDER_T;
  const across = (own: Skin, y0: number, y1: number, inside = y0): void => {
    bay.flat(own, [[HALF, inside, ORDER_T], [HALF, y0, 0], [HALF, y1, 0], [HALF, y1, ORDER_T]], jamb, returned);
  };
  // Beside a window they ask for the lobby's light, 0.6 m before the wall: the field's steps in its depth hold the stair hall's gold.
  if (!door) fit.within([A_HALF - s, VAUX_WEST_Z - 2]);
  across(FRONT.band, foot, BASE_Y, low);
  across(FRONT.brick, BASE_Y, BAND_Y);
  across(FRONT.band, BAND_Y, FRONT_SPRING_Y);
  fit.within(null);
  const inner = ORDER_T + CHAMFER;
  const face = (u: number, y0: number, y1: number): void => { bay.flat(FRONT.band, [[u, y0, ORDER_T], [HALF, y0, ORDER_T], [HALF, y1, ORDER_T], [u, y1, ORDER_T]], upright, back); };
  const wide = CLEAR_HALF + CHAMFER;
  face(CLEAR_HALF, low, STOP_LOW_Y);
  face(wide, STOP_LOW_Y, STOP_HIGH_Y);
  face(CLEAR_HALF, STOP_HIGH_Y, FRONT_LINTEL_Y);
  bay.flat(FRONT.band, [[CLEAR_HALF, STOP_LOW_Y, inner], [wide, STOP_LOW_Y, ORDER_T], [wide, STOP_HIGH_Y, ORDER_T], [CLEAR_HALF, STOP_HIGH_Y, inner]], jamb);
  bay.flat(FRONT.band, [[CLEAR_HALF, STOP_LOW_Y, ORDER_T], [wide, STOP_LOW_Y, ORDER_T], [CLEAR_HALF, STOP_LOW_Y, inner]], level);
  bay.flat(FRONT.band, [[CLEAR_HALF, STOP_HIGH_Y, inner], [wide, STOP_HIGH_Y, ORDER_T], [CLEAR_HALF, STOP_HIGH_Y, ORDER_T]], level);
  const square = (y0: number, y1: number): void => { bay.flat(FRONT.band, [[CLEAR_HALF, y0, inner], [CLEAR_HALF, y0, ORDER_T], [CLEAR_HALF, y1, ORDER_T], [CLEAR_HALF, y1, inner]], jamb); };
  square(low, STOP_LOW_Y);
  square(STOP_HIGH_Y, FRONT_LINTEL_Y);
  // The plaster runs from the stone to the gallery, over a step up behind the lintel.
  const sill = door ? L1 : APRON.y1;
  bay.flat(FRONT.plaster, [
    [CLEAR_HALF, sill, WALL], [CLEAR_HALF, sill, inner], [CLEAR_HALF, STOP_LOW_Y, inner], [CLEAR_HALF, STOP_HIGH_Y, inner], [CLEAR_HALF, FRONT_LINTEL_Y, inner],
    [CLEAR_HALF, FRONT_LINTEL_Y, LINTEL_T], [CLEAR_HALF, HEAD_Y, LINTEL_T], [CLEAR_HALF, HEAD_Y, WALL],
  ], jamb);
  // The brick over the arch, fanned from the bay's upper corner.
  bay.flat(FRONT.brick, [[BAY_HALF, BRICK_TOP_Y, 0], [0, BRICK_TOP_Y, 0], ...outerEdge().reverse(), [BAY_HALF, FRONT_SPRING_Y, 0]], upright);
}

/** What spans an opening: its lintel, the ledge over it, its threshold or its apron and sill. */
function spans(fit: Fit, s: number, door: boolean): void {
  const bay = new Bay(fit, RUN, s);
  const [c, w, h] = [CLEAR_HALF, CLEAR_HALF + CHAMFER, HALF];
  const across = (own: Skin, y0: number, y1: number, t: number, a: number, b: number, a1 = a, b1 = b): void => { bay.flat(own, [[a, y0, t], [b, y0, t], [b1, y1, t], [a1, y1, t]], upright, back); };
  const lintel = [FRONT.band, FRONT_LINTEL_Y, FRONT_SPRING_Y, ORDER_T] as const;
  across(...lintel, -h, -c, -h, -w);
  across(...lintel, -c, c, -w, w);
  across(...lintel, c, h, w, h);
  const inner = ORDER_T + CHAMFER;
  bay.flat(FRONT.band, [[-w, FRONT_SPRING_Y, ORDER_T], [w, FRONT_SPRING_Y, ORDER_T], [c, FRONT_SPRING_Y, inner], [c, FRONT_SPRING_Y, 0.5], [-c, FRONT_SPRING_Y, 0.5], [-c, FRONT_SPRING_Y, inner]], level, () => 0.1);
  bay.flat(FRONT.band, [[-c, FRONT_LINTEL_Y, LINTEL_T], [c, FRONT_LINTEL_Y, LINTEL_T], [c, FRONT_LINTEL_Y, ORDER_T], [-c, FRONT_LINTEL_Y, ORDER_T]], level, under);
  bay.flat(FRONT.plaster, [[c, FRONT_LINTEL_Y, LINTEL_T], [-c, FRONT_LINTEL_Y, LINTEL_T], [-c, HEAD_Y, LINTEL_T], [c, HEAD_Y, LINTEL_T]], upright);
  bay.flat(FRONT.plaster, [[-c, HEAD_Y, WALL], [c, HEAD_Y, WALL], [c, HEAD_Y, LINTEL_T], [-c, HEAD_Y, LINTEL_T]], level, under);
  if (door) {
    bay.flat(PAVING, [[-h, L1, 0], [h, L1, 0], [h, L1, ORDER_T], [-h, L1, ORDER_T]], level);
    bay.flat(PAVING, [[-c, L1, ORDER_T], [c, L1, ORDER_T], [c, L1, WALL], [-c, L1, WALL]], level);
    return;
  }
  // Under a window: the base's courses run through, and the apron leans back to the sill.
  bay.flat(jointed(FRONT.band, 1.722), [[-h, L1, 0], [h, L1, 0], [h, BASE_JOINT_Y, 0], [-h, BASE_JOINT_Y, 0]], ([u, y]) => [u, y - BASE_JOINT_Y]);
  bay.flat(FRONT.band, [[-h, BASE_JOINT_Y, 0], [h, BASE_JOINT_Y, 0], [h, APRON.y0, 0], [-h, APRON.y0, 0]], ([u, y]) => [u, y - BASE_JOINT_Y]);
  const y = APRON.y0 + ((APRON.y1 - APRON.y0) * ORDER_T) / APRON.t;
  bay.flat(FRONT.band, [[-h, APRON.y0, 0], [h, APRON.y0, 0], [h, y, ORDER_T], [c, y, ORDER_T], [-c, y, ORDER_T], [-h, y, ORDER_T]], ([u, , t]) => [u, 0.2 + t]);
  bay.flat(FRONT.band, [[-c, y, ORDER_T], [c, y, ORDER_T], [c, APRON.y1, APRON.t], [-c, APRON.y1, APRON.t]], ([u, , t]) => [u, 0.2 + t]);
  bay.flat(WHITE, [[-c, APRON.y1, APRON.t], [c, APRON.y1, APRON.t], [c, APRON.y1, WALL], [-c, APRON.y1, WALL]], level);
  frame(fit, s);
}

/** A window's white frame round its two lights, each with a mullion, and the stone transom between them under a sill of its own. */
function frame(fit: Fit, s: number): void {
  const [t0, t1] = [GLASS_T - 0.06, GLASS_T + 0.05];
  const box = (own: Skin, u0: number, u1: number, y0: number, y1: number, from = t0, to = t1): void => { fit.box(RUN, s + u0, s + u1, y0, y1, -to, -from, own); };
  const c = CLEAR_HALF;
  box(WHITE, -c, c, APRON.y1, LIGHTS[0][0]);
  for (const [y0, y1] of LIGHTS) for (const [a, b] of [[-c, -c + 0.09], [-0.075, 0.075], [c - 0.09, c]] as const) box(WHITE, a, b, y0, y1);
  box(FRONT.band, -c, c, LIGHTS[0][1], 7.97, ORDER_T + 0.05, 0.62);
  box(WHITE, -c, c, 7.97, LIGHTS[1][0], ORDER_T - 0.03, 0.62);
}

/** Repeats a part of the front `far` along it, the finish running on. */
function repeat(fit: Fit, from: Mark, until: Mark, far: number): void {
  fit.again(from, until, RUN.plan(0, 0), RUN.plan(far, 0), 0, far);
}

/** Draws the right half of a part of these bays for the first of them, mirrors it, and repeats the whole for the others. */
function arches(fit: Fit, [first, ...others]: readonly { readonly s: number }[], half: (bay: Bay, s: number) => void): void {
  if (!first) return;
  const { s } = first;
  const start = fit.mark;
  half(new Bay(fit, RUN, s), s);
  fit.mirrored(start, fit.mark, A_HALF - s, s);
  const drawn = fit.mark;
  for (const other of others) repeat(fit, start, drawn, other.s - s);
}

/** M (#61, #62): the cornice over the brick, (d out from its face, world Y): a fillet, a shadowed groove, a broad smooth fascia, a cove and its fillet, and the strip under the glass. */
const CORNICE: readonly P2[] = [
  [0, BRICK_TOP_Y], [0.05, 15.12], [0.085, 15.2], [0.1, 15.37], [0.06, 15.385], [0.06, 15.45], [0.135, 15.45], [0.135, 16.15], [0.1, 16.16], [0.1, 16.2], [0.15, 16.2],
  [0.165, 16.4], [0.215, 16.58], [0.31, 16.74], [0.34, 16.75], [0.4, 16.8], [0.4, 17.08], [0.43, 17.1], [0.45, 17.12], [0.45, 17.93], [0.4, COPING_TOP_Y], [0, COPING_TOP_Y],
];
/** Where along that girth the smooth fascia runs, and which of its corners the cove bends through: their joints stand far apart (M: 2 to 3 m). */
const FASCIA = 6;
const COVE = { from: 10, to: 13, joints: 2.9 } as const;

function cornice(fit: Fit): void {
  // Darker than the voussoirs' stone: #61 shows the cove at 1.9 times the band's brightness and #62 at two thirds of it, and it stands nearest the glass.
  const plain = tint(FRONT.white, 0.8);
  const [low, high] = [CORNICE.slice(0, COVE.from + 1), CORNICE.slice(COVE.to)];
  // Half a bay at a time, so its foot breaks where the brick's top does.
  const start = fit.mark;
  // Rays find half as much light again as the field on its undersides, and half of it on its ledges.
  fit.under((...[, , ny]) => (ny < -0.6 ? -0.5 : ny > 0.6 ? 0.5 : 0));
  fit.moulding(RUN, 0, BAY_HALF, low, (i) => (i === FASCIA ? jointed(plain, 4.35) : i === 4 || i === 8 ? tint(FRONT.band, 0.6) : plain));
  fit.moulding(RUN, 0, BAY_HALF, high, (i) => (i === 18 - COVE.to ? skin('dressed', '#919ea5') : plain));
  fit.under(null);
  cove(fit, 0, BAY_HALF, jointed(plain, COVE.joints));
  const drawn = fit.mark;
  for (let k = 1; k < 2 * BAYS.length; k++) repeat(fit, start, drawn, k * BAY_HALF);
}

/** The cove, round from the plumb to the overhang, one smooth hollow (M: 0.86 of the fascia's brightness in #61, 0.42 in #62), the darker the more it leans out. */
function cove(fit: Fit, a: number, b: number, own: Skin): void {
  const bend = CORNICE.slice(COVE.from, COVE.to + 1);
  const corner = (i: number): P2 => bend[Math.min(Math.max(i, 0), bend.length - 1)] ?? [0, 0];
  /** The way it faces at a corner, out and up: square to the line between the corners either side; plumb at its foot. */
  const way = (i: number): V3 => {
    const [p, q] = [corner(i - 1), corner(i + 1)];
    const [d, y] = i === 0 ? [0, 1] : [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(d, y);
    return [-RUN.uz * (y / l), -d / l, RUN.ux * (y / l)];
  };
  let girth = 0;
  for (let i = 0; i + 1 < bend.length; i++) {
    const [p, q] = [corner(i), corner(i + 1)];
    const next = girth + Math.hypot(q[0] - p[0], q[1] - p[1]);
    const at = (s: number, [d, y]: P2, n: number, g: number): readonly [V3, V3, P2, number] => [RUN.at(s, y, d), way(n), [s, g + 0.4], 0.18 + 0.08 * n];
    fit.bent([at(a, p, i, girth), at(b, p, i, girth), at(b, q, i + 1, next), at(a, q, i + 1, next)], own);
    girth = next;
  }
}
const tint = (own: Skin, by: number): Skin => ({ ...own, rgb: [own.rgb[0] * by, own.rgb[1] * by, own.rgb[2] * by] });

/** The wall's hidden faces: its foot, the walled-in ground storey, its two ends, its top, and the plaster of the rooms behind it with the openings. */
function body(fit: Fit): void {
  const at = (s: number, y: number, t: number) => RUN.at(s, y, -t);
  const place = (s: number, y: number): P2 => [s, y - L1];
  const [y0, y1, l] = [WALL_BASE_Y, COPING_TOP_Y, LENGTH];
  fit.quad(at(0, y0, 0), at(l, y0, 0), at(l, L1, 0), at(0, L1, 0), jointed(FRONT.band, 1.2), place(0, y0), place(l, y0), place(l, L1), place(0, L1));
  fit.quad(at(0, y0, WALL), at(l, y0, WALL), at(l, y0, 0), at(0, y0, 0), FRONT.band, [0, 1.2], [l, 1.2], [l, 0], [0, 0]);
  fit.quad(at(0, y1, 0), at(l, y1, 0), at(l, y1, WALL), at(0, y1, WALL), FRONT.band, [0, 0.1], [l, 0.1], [l, 1.3], [0, 1.3]);
  fit.quad(at(0, y0, WALL), at(0, y0, 0), at(0, y1, 0), at(0, y1, WALL), FRONT.brick, place(-WALL, y0), place(0, y0), place(0, y1), place(-WALL, y1));
  fit.quad(at(l, y0, 0), at(l, y0, WALL), at(l, y1, WALL), at(l, y1, 0), FRONT.brick, place(l, y0), place(l + WALL, y0), place(l + WALL, y1), place(l, y1));
  const inner = (s0: number, s1: number, low: number, high: number): void => {
    if (high - low > 1e-6) fit.quad(at(s1, low, WALL), at(s0, low, WALL), at(s0, high, WALL), at(s1, high, WALL), FRONT.plaster, place(-s1, low), place(-s0, low), place(-s0, high), place(-s1, high));
  };
  let from = 0;
  for (const { s, door } of BAYS) {
    const [a, b] = [s - CLEAR_HALF, s + CLEAR_HALF];
    const sill = door ? L1 : APRON.y1;
    for (const [p, q] of [[y0, L1], [L1, APRON.y1], [APRON.y1, HEAD_Y], [HEAD_Y, y1]] as const) inner(from, a, p, q);
    for (const [p, q] of [[y0, L1], [L1, sill], [HEAD_Y, y1]] as const) inner(a, b, p, q);
    from = b;
  }
  for (const [p, q] of [[y0, L1], [L1, APRON.y1], [APRON.y1, HEAD_Y], [HEAD_Y, y1]] as const) inner(from, l, p, q);
}

/** M (#61, #62): an exit sign 0.4 m wide on the plaster of each side doorway, on the jamb nearer the middle: a dark housing with a lit panel under it. */
const EXIT = { t: [0.45, 0.85], y0: 7.19, y1: 7.46, top: 7.51, out: 0.02 } as const;
const SIGN = skin('card', '#e6e2da', 4);

function exits(fit: Fit): void {
  const [z0, z1] = [VAUX_WEST_Z + EXIT.t[0], VAUX_WEST_Z + EXIT.t[1]];
  const x = VAUX_BAY - CLEAR_HALF;
  for (const run of [new Run([x, z1], [x, z0]), new Run([-x, z0], [-x, z1])]) {
    const [l, { y0, y1, top, out }] = [run.length, EXIT];
    fit.box(run, 0, l, y1, top, 0, out + 0.03, METAL);
    fit.box(run, 0, l, y0, y1, 0, out, METAL, FACE.left | FACE.right | FACE.top | FACE.bottom | FACE.back);
    const [w, h] = [l / 2, (y1 - y0) / 2];
    fit.quad(run.at(0, y0, out), run.at(l, y0, out), run.at(l, y1, out), run.at(0, y1, out), SIGN, [-w, -h], [w, -h], [w, h], [-w, h]);
  }
}

/** The whole front, from the footings to its coping, and what one sees through it: the stairs behind its windows (vaux-stairs.ts) and the lights in there. */
export function westFront(kit: Kit): void {
  const fit = new Fit(11_000);
  body(fit);
  piers(fit);
  for (const { s, door } of BAYS) spans(fit, s, door);
  arches(fit, BAYS, halfHead);
  arches(fit, BAYS.filter((b) => !b.door), (bay, s) => { halfOpening(fit, bay, s, false); });
  arches(fit, BAYS.filter((b) => b.door), (bay, s) => { halfOpening(fit, bay, s, true); });
  cornice(fit);
  exits(fit);
  westStairs(fit);
  drawWestLights(fit);
  kit.add(fit.build(), frontFitOut, new Matrix4());
  linings521(kit);
}

/** The panes of one window, a light over the other, in its bay's frame. */
const panes = (): BufferGeometry =>
  memo('vauxFrontPanes', () => {
    const c = CLEAR_HALF - 0.09;
    const g = new BufferGeometry();
    const corners = LIGHTS.flatMap(([y0, y1]) => [[-c, y0], [c, y0], [c, y1], [-c, y1]] as const);
    g.setAttribute('position', new Float32BufferAttribute(corners.flatMap(([x, y]) => [x, y, 0]), 3));
    g.setAttribute('normal', new Float32BufferAttribute(corners.flatMap(() => [0, 0, 1]), 3));
    g.setAttribute('uv', new Float32BufferAttribute(corners.flatMap(([x, y]) => [x, y]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    return sheet(g);
  });

/** Glass in the front's two windows and in the hall's two oculi. */
export function westFrontWindows(kit: Kit): void {
  const disc = cylinder(20);
  for (const z of [VAUX_HALL_WEST_Z - VAUX_HALL_WALL / 2, VAUX_HALL_EAST_Z + VAUX_HALL_WALL / 2]) {
    kit.add(disc, palette.glass, new Matrix4().makeTranslation(0, VAUX_OCULUS_Y, z).multiply(new Matrix4().makeRotationX(Math.PI / 2)).multiply(new Matrix4().makeScale(VAUX_OCULUS, 0.03, VAUX_OCULUS)));
  }
  for (const x of FRONT_ARCH_X) if (!doorway(x)) kit.add(panes(), windowGlass, placed(x, 0, VAUX_WEST_Z + GLASS_T, FACING.west));
}
