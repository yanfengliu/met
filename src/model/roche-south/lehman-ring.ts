/**
 * The Lehman Wing's gallery ring and court walls (lehman-ring-plan.ts says what each number was read from): the wall between ring and court with its square
 * ends and ivied sills, the wall inside the flights with its beams, the picture wall, the boarded ceiling under its shades, the carpet and its border, the
 * bronze rails, the hanging cloths and the sign over the court.
 */
import type { BufferGeometry } from 'three';

import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import { SIGN_BLUE, SKIN, skin } from './lehman-finish.js';
import { FACE, Fit } from './lehman-fit.js';
import { drawFrames } from './lehman-frames.js';
import { LINK_WALLS, poolsOn } from './lehman-hang.js';
import { drape } from './lehman-joinery.js';
import { drawPanel, drawSpot, GROUND_LIGHTS, RING_SPOTS } from './lehman-lamps.js';
import { COURT_OCTAGON_OUT, FLIGHT_LENGTH, FLIGHT_RISER, FLIGHT_START, FLIGHT_WIDTH, INNER_RING_THICKNESS, LEHMAN_BAND_LOW_Y, LEHMAN_INNER, LEHMAN_ROOF_Y, MAIN_SLAB, OUTER_RING_THICKNESS, STRIP_HEAD_Y, STRIP_WEST_Z } from './lehman-plan.js';
import {
  BASE_Y, BEAM_DEPTH, BOARD_SHARE, BOARDS, BORDER_OUTLINE, CARPET, CEILING_HIGH, CEILING_HIGH_Y, CEILING_LOW, CEILING_Y, CLOTH_Y, COURT_DOOR, COURT_SIDES,
  COURT_VOID, EAST_HEAD_Y, EAST_KERB_Y, HEAD_Y, KERB_Y, LANDING_FRONTS, LINE_Y, OPENING, PASSAGE, PROUD, RAIL_H, RING_SIDES, RING_TOP_Y, RING_WALL, SHADE_LIFT,
  SILL_Y, STAIR_BEAMS, STAIR_WALL, STAIR_WALLS,
} from './lehman-ring-plan.js';
import { Run, type Band, type Skin, type V3 } from './lehman-run.js';
import type { P2 } from './poly.js';

const G = GROUND_FLOOR_Y;
const M = MAIN_FLOOR_Y;
const UNDER = M - MAIN_SLAB;
/** The octagon's corners turn 45°: a mitre there moves this far along for each metre of depth. */
const MITRE = Math.tan(Math.PI / 8);
const all = (skin: Skin): Band[] => [{ to: 100, skin }];
const STONE = all(SKIN.stone);

/** The wall between the ring and the court, side by side: long walls with square ends, open flats under a lintel, and the kerb that carries the glass. */
function ringWall(fit: Fit): void {
  const thin = RING_WALL * Math.SQRT1_2 + PROUD;
  COURT_SIDES.forEach((side, i) => {
    const run = side.moved(PROUD);
    const l = run.length;
    const kerb = (y: number): void => {
      fit.wall({ run, s0: MITRE * PROUD, s1: l - MITRE * PROUD, y0: y, y1: RING_TOP_Y, depth: INNER_RING_THICKNESS + PROUD, front: STONE, back: STONE, cut: [-MITRE, -MITRE] });
    };
    if (i % 2 === 1) {
      const east = i < 4;
      const top = east ? EAST_KERB_Y : KERB_Y;
      const [a, b] = i === 1 || i === 5 ? OPENING : [l - OPENING[1], l - OPENING[0]];
      fit.wall({ run, y0: G, y1: top, depth: RING_WALL + PROUD, front: STONE, back: STONE, holes: [{ s0: a, s1: b, y0: SILL_Y, y1: east ? EAST_HEAD_Y : HEAD_Y }] });
      kerb(top);
      return;
    }
    // Under the main floor: a wall between the long walls' ends, with the court's door on the north and south.
    const mid = l / 2;
    const door = i === 0 || i === 4 ? [{ s0: mid - COURT_DOOR.width / 2, s1: mid + COURT_DOOR.width / 2, y0: G, y1: G + COURT_DOOR.height }] : [];
    fit.wall({ run, s0: PROUD, s1: l - PROUD, y0: G, y1: UNDER, depth: thin, front: STONE, back: STONE, cut: [-1, -1], holes: door });
    if (i === 2) {
      // The east flat opens on the 1880 front: only a lintel over its central arch, on the lead flat at the skylight's head (exterior.md section 9).
      kerb(STRIP_HEAD_Y + 0.06);
      return;
    }
    // Over the opening the lintel ends against the long walls' square ends, or on the kerb's mitre where an east wall already has its kerb.
    const [c0, c1] = i === 0 ? [1, MITRE] : i === 4 ? [MITRE, 1] : [1, 1];
    fit.wall({ run, s0: c0 * PROUD, s1: l - c1 * PROUD, y0: HEAD_Y, y1: KERB_Y, depth: thin, front: STONE, back: STONE, cut: [-c0, -c1] });
    kerb(KERB_Y);
  });
}

/** The wall inside the flights: four lengths, each with one wide opening, and the beams over the gaps between them. */
function stairWall(fit: Fit): void {
  for (const run of STAIR_WALLS) {
    const hole = { s0: STAIR_WALL.solid, s1: run.length - STAIR_WALL.solid, y0: SILL_Y, y1: HEAD_Y };
    fit.wall({ run, y0: G, y1: RING_TOP_Y, depth: STAIR_WALL.thickness, front: STONE, back: STONE, cut: [-1, -1], holes: [hole] });
  }
  for (const run of STAIR_BEAMS) fit.wall({ run, y0: HEAD_Y, y1: RING_TOP_Y, depth: BEAM_DEPTH, front: STONE, back: STONE, ends: [null, null] });
}

type RingSide = keyof typeof RING_SIDES;

/** The picture wall's rows from the ground up (#30); behind the first board it is in the dark. */
const PICTURE_WALL: readonly Band[] = [
  { to: M, skin: SKIN.stone },
  { to: BASE_Y, skin: SKIN.band },
  { to: LINE_Y, skin: SKIN.line },
  { to: CLOTH_Y, skin: SKIN.cream },
  { to: CEILING_Y, skin: SKIN.band },
  { to: 100, skin: SKIN.dusk },
];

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

/** The link's outer walls, dressed like the picture wall. */
function linkWalls(fit: Fit): void {
  const bands: readonly Band[] = [...PICTURE_WALL.slice(1, -1), { to: 100, skin: SKIN.ceiling }];
  for (const [name, cut] of [['south-straight', [0, MITRE]], ['south-slant', [MITRE, 0]], ['north-slant', [0, MITRE]], ['north-straight', [MITRE, 0]]] as const) {
    const run = LINK_WALLS[name];
    // Round the outer corner between the two walls the linings meet on its bisector.
    const [a, b] = [cut[0] * -0.03, run.length + cut[1] * 0.03];
    fit.wall({ run, s0: a, s1: b, y0: M, y1: LEHMAN_ROOF_Y - MAIN_SLAB, depth: 0.03, front: bands, cut, pools: poolsOn(`link/${name}`) });
  }
}

/** Boards up the ceiling's slope, mitred where two sides meet, and what closes their two ends by the link, whose ceiling is flat. */
function boards(fit: Fit): void {
  const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const spot = (k: number, t: number, dy = 0): V3 => {
    const p = lerp(CEILING_LOW[k] ?? [0, 0], CEILING_HIGH[k] ?? [0, 0], t);
    return [p[0], CEILING_Y + (CEILING_HIGH_Y - CEILING_Y) * t + dy, p[1]];
  };
  for (let k = 0; k < 5; k++) for (let j = 0; j < BOARDS; j++) {
    const t0 = (j + 0.3) / BOARDS;
    const t1 = t0 + BOARD_SHARE / BOARDS;
    // Without edges: from the floor nobody sees them, and light from over the shades would whiten them.
    fit.board([spot(k + 1, t0), spot(k, t0), spot(k, t1), spot(k + 1, t1)], 0.035, SKIN.board, SKIN.board, [false, false, false, false]);
  }
  const ceiling = LEHMAN_ROOF_Y - MAIN_SLAB;
  const sum = ([x, y, z]: V3, up: number): V3 => [x, y + up, z];
  const reach = (ceiling - CEILING_Y + 0.02) / (CEILING_HIGH_Y - CEILING_Y);
  for (const k of [0, 5]) {
    const [low, tip] = [spot(k, 0, -0.02), spot(k, reach, -0.02)];
    const run = new Run([low[0], low[2]], [tip[0], tip[2]]);
    // Under the slope a wedge up to the link's ceiling, and past the point where the two meet a wedge from that ceiling up to the slope.
    const top = spot(k, 1, -0.02);
    const l = Math.hypot(top[0] - low[0], top[2] - low[2]);
    // Which side of the line the ring is on.
    const way = Math.sign(run.locate(CEILING_LOW[k === 0 ? 1 : 4] ?? [0, 0]).d);
    const wedge = (corners: readonly [P2, P2, P2]): void => {
      const face = (d: number): V3[] => corners.map(([s, y]) => run.at(s, y, d));
      // On the ring's side it stands before the foot of the gable on the roof (lehman.ts).
      const [front, back] = way > 0 ? [face(0.09), face(-0.05)] : [face(0.05), face(-0.09)];
      const at = (list: readonly V3[], i: number): V3 => list[i % 3] ?? low;
      for (const [list, n, order] of [[front, 1, [0, 1, 2]], [back, -1, [2, 1, 0]]] as const) {
        const [p, q, r] = order.map((i) => fit.vertex(at(list, i), -run.uz * n, 0, run.ux * n, SKIN.ceiling, ...corners[i]));
        fit.triangle(p ?? 0, q ?? 0, r ?? 0);
      }
      // Its level and its sloping edge; the upright one is hidden.
      const zero: P2 = [0, 0];
      corners.forEach(([s], i) => {
        if (Math.abs((corners[(i + 1) % 3]?.[0] ?? 0) - s) > 0.01) fit.quad(at(back, i), at(back, i + 1), at(front, i + 1), at(front, i), SKIN.ceiling, zero, zero, zero, zero);
      });
    };
    wedge([[0, low[1]], [run.length, ceiling], [0, ceiling]]);
    wedge([[run.length, ceiling], [l, ceiling], [l, top[1]]]);
    // The boards' ends are let into a dark beam that goes up through the shades: without it one looks past them at the gable on the roof (lehman.ts) and the
    // day over it. Its face takes the light the shades take.
    const [s1, y1] = [l + 0.3, top[1] + (0.3 * (top[1] - low[1])) / l];
    const edge = (s: number, y: number, d: number): V3 => run.at(s, y - 0.005, way * d);
    const [a, b, c, d] = [edge(0, low[1], 0.045), edge(s1, y1, 0.045), edge(s1, y1, 0.21), edge(0, low[1], 0.21)];
    const high = SHADE_LIFT + 0.075;
    fit.board(way > 0 ? [a, b, c, d] : [d, c, b, a], high, SKIN.dusk, SKIN.dusk, [false, false, false, false]);
    const ids = [d, c, sum(c, high), sum(d, high)].map((p) => fit.vertex(p, 0, -1, 0, SKIN.dusk, 0, 0));
    for (const [p, q, r] of [[0, 1, 2], [0, 2, 3]] as const) {
      if (way > 0) fit.triangle(ids[p] ?? 0, ids[q] ?? 0, ids[r] ?? 0);
      else fit.triangle(ids[p] ?? 0, ids[r] ?? 0, ids[q] ?? 0);
    }
  }
  // The link's flat ceiling, under the roof's slab.
  const none: P2 = [0, 0];
  for (const [corner, slant, kerb, tip] of [[11, 0, 1, 2], [2, 5, 4, 3]] as const) {
    const c = LEHMAN_INNER[corner] ?? none;
    const l = CEILING_LOW[slant] ?? none;
    const k0 = COURT_OCTAGON_OUT[kerb] ?? none;
    const k1 = COURT_OCTAGON_OUT[tip] ?? none;
    const end = lerp(k0, k1, (STRIP_WEST_Z - k0[1]) / (k1[1] - k0[1]));
    fit.plate([[c[0], STRIP_WEST_Z], c, [l[0], c[1] - Math.abs(l[0] - c[0])], l, k0, end], [], ceiling - 0.05, ceiling, SKIN.ceiling, SKIN.ceiling, SKIN.ceiling);
  }
}

/** The shades under the glass: a thin cloth over the boards that spreads the day. It has a material of its own (materials.ts). */
export function ringShades(): BufferGeometry {
  const fit = new Fit();
  for (let k = 0; k < 5; k++) {
    const [l0, l1, h0, h1] = [CEILING_LOW[k], CEILING_LOW[k + 1], CEILING_HIGH[k], CEILING_HIGH[k + 1]].map((p) => p ?? [0, 0]) as [P2, P2, P2, P2];
    // At the court's wall it ends just under the kerb that carries the glass.
    const [lo, hi] = [CEILING_Y + SHADE_LIFT, KERB_Y - 0.025];
    fit.board([[l1[0], lo, l1[1]], [l0[0], lo, l0[1]], [h0[0], hi, h0[1]], [h1[0], hi, h1[1]]], 0.02, SKIN.shade, SKIN.shade, [true, k === 0, true, k === 4]);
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
  const fit = new Fit(14_000);
  ringWall(fit);
  stairWall(fit);
  pictureWall(fit);
  linkWalls(fit);
  boards(fit);
  rails(fit);
  sign(fit);
  handrails(fit);
  cloths(fit);
  for (const spot of RING_SPOTS) drawSpot(fit, spot);
  for (const light of GROUND_LIGHTS) drawPanel(fit, light);
  drawFrames(fit, (wall) => wall.startsWith('ring/') || wall.startsWith('link/'));
  fit.plate(BORDER_OUTLINE, [COURT_VOID], M, M + 0.01, SKIN.border, SKIN.border, SKIN.border, [Math.SQRT1_2, Math.SQRT1_2]);
  // Seed 1: with the pictures' light along the wall's foot.
  const carpet: Skin = { ...SKIN.carpet, seed: 1 };
  fit.plate(CARPET, [], M, M + 0.012, carpet, carpet, carpet);
  return fit.build();
}
