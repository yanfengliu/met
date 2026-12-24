/**
 * The Lehman Wing's gallery ring and court walls (lehman-ring-plan.ts says what each number was read from): the wall between ring and court with its square
 * ends and ivied sills, the wall inside the flights with its beams, the picture wall, the boarded ceiling under its shades, the carpet and its border, the
 * bronze rails, the hanging cloths and the sign over the court. The lobby it opens to on the east is in lehman-lobby.ts.
 */
import type { BufferGeometry } from 'three';

import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import { SIGN_BLUE, SKIN, skin } from './lehman-finish.js';
import { FACE, Fit } from './lehman-fit.js';
import { drawFrames } from './lehman-frames.js';
import { poolsOn } from './lehman-hang.js';
import { drape } from './lehman-joinery.js';
import { drawPanel, GROUND_LIGHTS, RING_SPOTS } from './lehman-lamps.js';
import { drawLobbyLights } from './lehman-lobby-lights.js';
import { between, DIM_Y, lobby, PICTURE_WALL } from './lehman-lobby.js';
import { FLIGHT_LENGTH, FLIGHT_RISER, FLIGHT_ROOF_Y, FLIGHT_START, FLIGHT_WIDTH, INNER_RING_THICKNESS, LEAN_FOOT, LEHMAN_BAND_LOW_Y, LEHMAN_INNER, MAIN_SLAB, OUTER_RING_THICKNESS } from './lehman-plan.js';
import {
  BASE_Y, BEAM_DEPTH, BOARD_SHARE, BOARDS, BORDER_OUTLINE, CARPET, CEILING_HIGH, CEILING_HIGH_Y, CEILING_LOW, CEILING_Y, COURT_DOOR, COURT_SIDES, COURT_VOID,
  EAST_END, HEAD_Y, KERB_Y, LANDING_FRONTS, LINE_Y, OPENING, PASSAGE, PROUD, RAIL_H, RING_SIDES, RING_TOP_Y, RING_WALL, SHADE_LIFT, SILL_Y,
  STAIR_BEAMS, STAIR_SILL_Y, STAIR_WALL, STAIR_WALLS, TIP_BEAM_Y,
} from './lehman-ring-plan.js';
import type { Band, Run, Skin, V3 } from './lehman-run.js';
import { drawSpot } from './lehman-spots.js';
import type { P2 } from './poly.js';

const G = GROUND_FLOOR_Y;
const M = MAIN_FLOOR_Y;
const UNDER = M - MAIN_SLAB;
/** The octagon's corners turn 45°: a mitre there moves this far along for each metre of depth. */
const MITRE = Math.tan(Math.PI / 8);
const all = (skin: Skin): Band[] => [{ to: 100, skin }];
const STONE = all(SKIN.stone);

/** The wall between the ring and the court, side by side: long walls with square ends, open flats under a lintel, and the rim on it that carries the glass. */
function ringWall(fit: Fit): void {
  const thin = RING_WALL * Math.SQRT1_2 + PROUD;
  COURT_SIDES.forEach((side, i) => {
    const run = side.moved(PROUD);
    const l = run.length;
    const rim = { run, s0: MITRE * PROUD, s1: l - MITRE * PROUD, y0: KERB_Y, y1: RING_TOP_Y, depth: INNER_RING_THICKNESS + PROUD, front: STONE, back: STONE } as const;
    if (i % 2 === 1) {
      const [a, b] = i === 1 || i === 5 ? OPENING : [l - OPENING[1], l - OPENING[0]];
      // The two openings by the lobby are as high as the beam between them (#60).
      const holes = [{ s0: a, s1: b, y0: SILL_Y, y1: i === 1 || i === 3 ? TIP_BEAM_Y : HEAD_Y }];
      // By the lobby both walls end square short of the court's tip, and their rim at the rim along the light (lehman-lobby.ts).
      const light = Math.abs((LEAN_FOOT[0] - 0.05 - run.a[1]) / run.uz);
      if (i === 1) holes.push({ s0: l - EAST_END, s1: l, y0: M, y1: KERB_Y });
      if (i === 3) holes.push({ s0: 0, s1: EAST_END, y0: M, y1: KERB_Y });
      fit.under(between(1));
      fit.wall({ run, y0: G, y1: KERB_Y, depth: RING_WALL + PROUD, front: STONE, back: STONE, holes, levels: [DIM_Y] });
      fit.under(null);
      fit.wall(i === 1 ? { ...rim, s1: light, cut: [-MITRE, 1] } : i === 3 ? { ...rim, s0: light, cut: [1, -MITRE] } : { ...rim, cut: [-MITRE, -MITRE] });
      return;
    }
    // Under the main floor: a wall between the long walls' ends, with the court's door on the north and south.
    const mid = l / 2;
    const door = i === 0 || i === 4 ? [{ s0: mid - COURT_DOOR.width / 2, s1: mid + COURT_DOOR.width / 2, y0: G, y1: G + COURT_DOOR.height }] : [];
    fit.wall({ run, s0: PROUD, s1: l - PROUD, y0: G, y1: UNDER, depth: thin, front: STONE, back: STONE, cut: [-1, -1], holes: door });
    // The east flat is open to the lobby up to its beam.
    if (i === 2) return;
    fit.wall({ run, s0: PROUD, s1: l - PROUD, y0: HEAD_Y, y1: KERB_Y, depth: thin, front: STONE, back: STONE, cut: [-1, -1] });
    fit.wall({ ...rim, cut: [-MITRE, -MITRE] });
  });
}

/** The wall inside the flights: four lengths, each with one wide opening, and the beams over the gaps between them; it carries the roof over the flights. */
function stairWall(fit: Fit): void {
  fit.under(between(-1));
  for (const run of STAIR_WALLS) {
    const hole = { s0: STAIR_WALL.solid, s1: run.length - STAIR_WALL.solid, y0: STAIR_SILL_Y, y1: HEAD_Y };
    fit.wall({ run, y0: G, y1: FLIGHT_ROOF_Y, depth: STAIR_WALL.thickness, front: STONE, back: STONE, cut: [-1, -1], holes: [hole], levels: [DIM_Y] });
  }
  for (const run of STAIR_BEAMS) fit.wall({ run, y0: HEAD_Y, y1: FLIGHT_ROOF_Y, depth: BEAM_DEPTH, front: STONE, back: STONE, ends: [null, null] });
  fit.under(null);
}

type RingSide = keyof typeof RING_SIDES;

/** The ring's outer wall: its body, its rows and its passages. Its other face belongs to the rooms, which line it. */
function pictureWall(fit: Fit): void {
  const sides = Object.entries(RING_SIDES) as [RingSide, Run][];
  for (const [name, run] of sides) {
    const side = name === 'north' || name === 'south';
    const passage = side
      ? PASSAGE.side.map((z) => run.locate([run.a[0], z]).s).sort((p, q) => p - q)
      : name === 'west' ? [run.length / 2 - PASSAGE.west / 2, run.length / 2 + PASSAGE.west / 2] : [];
    const [p0, p1] = passage;
    const doors = p0 !== undefined && p1 !== undefined ? [{ s0: p0, s1: p1, y0: M, y1: M + PASSAGE.height }] : [];
    // On the ground floor the doors of the exhibition galleries round the court stand as they did.
    const below = (side || name === 'west' ? [run.length / 2] : [run.length / 2 - 5.3, run.length / 2 + 5.3]).map((s) => ({ s0: s - 1.1, s1: s + 1.1, y0: G, y1: G + 3.4 }));
    const cut: [number, number] = name === 'north' ? [-MITRE, 0] : name === 'south' ? [0, -MITRE] : [-MITRE, -MITRE];
    fit.wall({ run, y0: G, y1: LEHMAN_BAND_LOW_Y, depth: OUTER_RING_THICKNESS, front: PICTURE_WALL, holes: [...doors, ...below], reveal: SKIN.band, cut, pools: poolsOn(`ring/${name}`) });
    for (const d of doors) fit.box(run, d.s0, d.s1, M, M + 0.012, -OUTER_RING_THICKNESS - 0.03, 0, SKIN.border, FACE.top | FACE.bottom);
    // The dark line stands a little proud and catches the light along its top.
    const spans: P2[] = p0 !== undefined && p1 !== undefined ? [[0, p0], [p1, run.length]] : [[0, run.length]];
    for (const [a, b] of spans) fit.box(run, a, b, BASE_Y, LINE_Y, 0, 0.018, SKIN.line, FACE.front | FACE.top | FACE.bottom);
  }
}

/**
 * The boarded slope's corners, from the lobby's northern corner round the ring to its southern: over the ring's walls, and at each end a triangle more, in which it
 * turns from the ring's end to the corner of the link's walls and meets the lobby's level ceiling.
 */
const corner = (list: readonly P2[], i: number): P2 => list[i] ?? [0, 0];
const SLOPE_LOW: readonly P2[] = [corner(CEILING_LOW, 0), ...CEILING_LOW, corner(CEILING_LOW, 5)];
const SLOPE_HIGH: readonly P2[] = [corner(LEHMAN_INNER, 11), ...CEILING_HIGH, corner(LEHMAN_INNER, 2)];

/** Boards up that slope, mitred where two sides meet. */
function boards(fit: Fit): void {
  const spot = (k: number, t: number): V3 => {
    const [a, b] = [corner(SLOPE_LOW, k), corner(SLOPE_HIGH, k)];
    return [a[0] + (b[0] - a[0]) * t, CEILING_Y + (CEILING_HIGH_Y - CEILING_Y) * t, a[1] + (b[1] - a[1]) * t];
  };
  for (let k = 0; k + 1 < SLOPE_LOW.length; k++) for (let j = 0; j < BOARDS; j++) {
    const t0 = (j + 0.3) / BOARDS;
    const t1 = t0 + BOARD_SHARE / BOARDS;
    // Without edges: from the floor nobody sees them, and light from over the shades would whiten them.
    fit.board([spot(k + 1, t0), spot(k, t0), spot(k, t1), spot(k + 1, t1)], 0.035, SKIN.board, SKIN.board, [false, false, false, false]);
  }
}

/** The shades under the glass: a thin cloth over the boards that spreads the day. It has a material of its own (materials.ts). */
export function ringShades(): BufferGeometry {
  const fit = new Fit();
  // At the court's wall it ends just under the rim that carries the glass.
  const [lo, hi, thick] = [CEILING_Y + SHADE_LIFT, KERB_Y - 0.025, 0.02];
  const last = SLOPE_LOW.length - 2;
  for (let k = 0; k <= last; k++) {
    const at = ([x, z]: P2, y: number): V3 => [x, y, z];
    const [l0, l1, h0, h1] = [at(corner(SLOPE_LOW, k), lo), at(corner(SLOPE_LOW, k + 1), lo), at(corner(SLOPE_HIGH, k), hi), at(corner(SLOPE_HIGH, k + 1), hi)];
    if (k > 0 && k < last) {
      fit.board([l1, l0, h0, h1], thick, SKIN.shade, SKIN.shade, [true, false, true, false]);
      continue;
    }
    const under = [l0, h0, h1];
    const over = under.map(([x, y, z]): V3 => [x, y + thick, z]);
    const none: P2[] = [[0, 0], [0, 0], [0, 0]];
    fit.face(under, none, SKIN.shade);
    fit.face([...over].reverse(), none, SKIN.shade);
    under.forEach((p, i) => {
      const n = (i + 1) % 3;
      fit.quad(under[n] ?? p, p, over[i] ?? p, over[n] ?? p, SKIN.shade, [0, 0], [0, 0], [0, 0], [0, 0]);
    });
  }
  return fit.build();
}

/** A bronze rail (#30): a broad top bar, flat posts, and a thin bar low between them. */
export function rail(fit: Fit, run: Run, s0: number, s1: number, floor: number, bays = Math.max(1, Math.round((s1 - s0) / 1.45))): void {
  fit.box(run, s0, s1, floor + RAIL_H - 0.045, floor + RAIL_H, -0.032, 0.032, SKIN.bronze);
  fit.box(run, s0, s1, floor + 0.115, floor + 0.14, -0.006, 0.006, SKIN.bronze);
  for (let i = 0; i <= bays; i++) {
    const s = Math.min(s1 - 0.024, Math.max(s0 + 0.024, s0 + ((s1 - s0) * i) / bays));
    fit.box(run, s - 0.024, s + 0.024, floor, floor + RAIL_H - 0.045, -0.009, 0.009, SKIN.bronze);
  }
}

function rails(fit: Fit): void {
  // At the slab's edge in the two open flats, and on the landings' fronts over the court.
  for (const i of [0, 4]) {
    const run = COURT_SIDES[i];
    if (run) rail(fit, run.moved(-0.07), 0, run.length, M + 0.01);
  }
  for (const run of LANDING_FRONTS) rail(fit, run.moved(-0.07), 0, run.length, M + 0.01);
  // The slab's edge under them is dressed in the border's stone (#30 shows the landing's).
  for (const run of [COURT_SIDES[0], COURT_SIDES[4], ...LANDING_FRONTS]) {
    if (run) fit.box(run, 0, run.length, UNDER - 0.004, M + 0.008, -0.02, 0.004, SKIN.border, FACE.front | FACE.top | FACE.bottom);
  }
}

/** The sign that hangs under the west landing's edge in #30, pale blue, 0.82 m high. It named an exhibition there; here it has the wing's name, a choice. */
function sign(fit: Fit): void {
  const run = LANDING_FRONTS[1];
  if (!run) return;
  const [l, y0, y1] = [run.length, UNDER - 0.82, UNDER];
  fit.box(run, 0, l, y0, y1, -0.05, -0.02, skin('paint', SIGN_BLUE), FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom);
  const [u, v] = [l / 2, (y1 - y0) / 2];
  fit.quad(run.at(0, y0, -0.02), run.at(l, y0, -0.02), run.at(l, y1, -0.02), run.at(0, y1, -0.02), skin('card', SIGN_BLUE, 3), [-u, -v], [u, -v], [u, v], [-u, v]);
}

/** Handrails up both walls of each flight, 0.9 m over its nosings (#30 shows the one on the ring's side). */
function handrails(fit: Fit): void {
  COURT_SIDES.forEach((run, i) => {
    if (i % 2 === 0) return;
    const s = (v: number): number => (i === 1 || i === 5 ? v : run.length - v);
    for (const d of [PROUD + 0.065, FLIGHT_WIDTH + 0.02 - 0.065]) {
      fit.beam(run.at(s(FLIGHT_START), G + FLIGHT_RISER + 0.88, d), run.at(s(FLIGHT_START + FLIGHT_LENGTH), M + 0.88, d), 0.045, 0.04, SKIN.bronze);
    }
  });
}

/** Long grey cloths that hang in two of the openings (#30), and a third where the plan mirrors the second (a choice). */
function cloths(fit: Fit): void {
  const cloth = (run: Run, s0: number, s1: number, y0: number, d: number): void => {
    const n = Math.round((s1 - s0) / 0.21);
    const wave = (i: number): number => 0.018 * Math.sin(i * 1.45) + 0.012 * Math.sin(i * 0.61 + 1);
    drape(fit, run, n, 1, (i, j) => run.at(s0 + ((s1 - s0) * i) / n, j === 0 ? y0 : HEAD_Y, d + wave(i)), 0.006, SKIN.shade, (i, j) => [((s1 - s0) * i) / n, j === 0 ? y0 - M : HEAD_Y - M]);
  };
  const [west, south, north] = [COURT_SIDES[6], COURT_SIDES[5], COURT_SIDES[7]];
  if (!west || !south || !north) return;
  cloth(west, 0.35, west.length - 0.35, M + 3.48, -0.2);
  cloth(south, OPENING[1] - 2.7, OPENING[1] - 0.12, M + 2.62, -0.15);
  cloth(north, north.length - OPENING[1] + 0.12, north.length - OPENING[1] + 2.7, M + 2.62, -0.15);
}

/** Everything of the ring and the court's walls that the fit-out's one material draws. */
export function ringFitOut(): BufferGeometry {
  const fit = new Fit(16_000);
  ringWall(fit);
  stairWall(fit);
  pictureWall(fit);
  lobby(fit);
  boards(fit);
  rails(fit);
  sign(fit);
  handrails(fit);
  cloths(fit);
  for (const spot of RING_SPOTS) drawSpot(fit, spot);
  drawLobbyLights(fit);
  for (const light of GROUND_LIGHTS) drawPanel(fit, light);
  drawFrames(fit, (wall) => wall.startsWith('ring/') || wall.startsWith('link/'));
  fit.plate(BORDER_OUTLINE, [COURT_VOID], M, M + 0.01, SKIN.border, SKIN.border, SKIN.border, [Math.SQRT1_2, Math.SQRT1_2]);
  // Seed 1: with the pictures' light along the wall's foot.
  const carpet: Skin = { ...SKIN.carpet, seed: 1 };
  fit.plate(CARPET, [], M, M + 0.012, carpet, carpet, carpet);
  return fit.build();
}
