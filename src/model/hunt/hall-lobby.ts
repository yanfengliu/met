/**
 * What makes the Great Hall a working lobby (P1, Daderot 2020, from the north balcony; P2, TheCatalyst31 2025, from the floor): five ticket kiosks along the
 * west wall, a queue between brass posts and black ropes on the east, signs on stands and hanging between the end columns, benches, a bin under tablets
 * of names, a clock and plans on the terracotta walls, mats from the doors, and the king north of the desk (./hall-pharaoh.ts). All of it is one mesh in
 * ./hall-print.ts's material, the mats another.
 * Places are read in P1 with its solved camera on the plane each thing stands in, heights stretched by 1.8% as this model's storey is.
 * The nave but for the king, the way in from the doors and the ways round him and the desk stay clear (src/model/hunt/routes.ts).
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import type { MeshBuilder } from '../lib/index.js';
import { ProfilePen, type V2 } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { latheInto } from '../lib/sweep.js';
import { ENTRANCE_DOOR_Z } from './arches.js';
import { HALL_X, MAIN, NAVE_MID_Z, PIER_X } from './dims.js';
import { dust, lazy, Painted, plate, risen } from './hall-build.js';
import { tube } from './hall-carving.js';
import { COLUMN_TOP, CROSS, CURTAIN, EAST, EDGE_SET, END_COLUMN_X, END_COLUMNS, kioskX, PIER, TICKETS, WEST } from './hall-dims.js';
import { hall } from './hall-materials.js';
import { pharaoh } from './hall-pharaoh.js';
import { CLOCK, Fittings, NORTH_SIGNS, PLAN, print, QUEUE, SCREEN, SHOP, SHOP_PLATE, SOUTH_SIGNS, STANDS, TABLET, type Stuff } from './hall-print.js';
import { GRATING, GRATINGS } from './hall-walls.js';
import { at } from './shapes.js';

const BRASS = '#d9b978';
const POLISHED: Stuff = { rough: 0.28, metal: true };
const STEEL: Stuff = { rough: 0.38, metal: true };
const SATIN: Stuff = { rough: 0.42 };
const DULL: Stuff = { rough: 0.8 };
const BLACK = '#1e1d1f';
const Y = (h: number): number => MAIN + h;

const tilt = (x: number, y: number, z: number, back: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(-back));

/** A ticket kiosk, facing +Z: a black slab with a leaning screen in its upper half over a card reader and a slot, on a wide plate (P1). */
function kiosk(f: Fittings, place: THREE.Matrix4): void {
  const mark = f.vertexCount;
  const lean = Math.atan(TICKETS.slope);
  const side: readonly V2[] = [[-0.13, 0.015], [0.12, 0.015], [0.12, 0.93], [0.07, 1.83], [0.045, 1.87], [-0.13, 1.87]];
  f.plain(BLACK, SATIN, (b) => {
    const from = b.vertexCount;
    plate(b, side, [], -0.23, 0.23);
    // The side view's x is depth: turn it to face +Z.
    b.transform(from, new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    b.box([-0.275, 0, -0.28], [0.275, 0.016, 0.19]);
  });
  const face = (y: number): number => 0.12 - (y - 0.93) * TICKETS.slope;
  f.plain('#0c0c0d', { rough: 0.2 }, (b) => {
    const from = b.vertexCount;
    b.box([-0.2, -0.36, -0.01], [0.2, 0.36, 0.006]);
    b.transform(from, tilt(0, TICKETS.centre, face(TICKETS.centre), lean));
  });
  f.board(SCREEN, tilt(0, TICKETS.centre, face(TICKETS.centre) + 0.0095, lean), TICKETS.width, TICKETS.height, 0.004, '#0c0c0d', SATIN);
  f.plain('#3a3a3e', SATIN, (b) => {
    b.box([0.05, 0.76, 0.1], [0.14, 0.9, 0.155]);
    b.box([-0.16, 0.8, 0.1], [-0.02, 0.83, 0.135]);
  });
  f.plain('#8fd0a4', { rough: 0.3 }, (b) => { b.box([0.062, 0.845, 0.15], [0.128, 0.885, 0.157], ['-z']); });
  f.move(mark, place);
}

const POST_TOP = 0.93;
/** The weighted foot of a brass post. */
const FOOT = new ProfilePen(0, 0).to(0.165, 0).to(0.165, 0.014).to(0.14, 0.032).to(0.05, 0.05).to(0, 0.06).open();
/** A brass post. */
function post(f: Fittings, x: number, z: number): void {
  f.plain(BRASS, POLISHED, (b) => {
    const mark = b.vertexCount;
    latheInto(b, FOOT, { segments: 13 });
    latheInto(b, new ProfilePen(0, 0.04).to(0.04, 0.04).to(0.026, 0.085).to(0.024, 0.87).to(0.037, 0.88).to(0.037, 0.925).to(0.026, 0.94).to(0.026, 0.955).to(0.043, 0.985).to(0.034, 1.02).to(0, 1.035).open(), { segments: 9 });
    b.transform(mark, at(x, MAIN, z));
  });
}

/** A rope between two posts, hanging `sag` in the middle, on a brass hook at each end. */
function rope(f: Fittings, a: V2, c: V2, sag = 0.24): void {
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  const length = Math.hypot(dx, dz);
  const point = (t: number): THREE.Vector3 => new THREE.Vector3(a[0] + dx * t, Y(POST_TOP - 0.03) - sag * 4 * t * (1 - t), a[1] + dz * t);
  const edge = 0.07 / length;
  const steps = 10;
  f.plain('#191819', { rough: 0.95 }, (b) => { tube(b, [point(edge * 0.6), ...Array.from({ length: steps + 1 }, (_, k) => point(edge + ((1 - 2 * edge) * k) / steps)), point(1 - edge * 0.6)], () => 0.017, 6); });
  f.plain(BRASS, POLISHED, (b) => {
    for (const [from, to] of [[0.02 / length, edge + 0.05 / length], [1 - edge - 0.05 / length, 1 - 0.02 / length]] as const) tube(b, [point(from), point(from).lerp(point(to), 0.25), point(from).lerp(point(to), 0.8), point(to)], () => 0.021, 6);
  });
}

/** A small dark plate on a brass post, as P1 shows at the queue's ends, facing +Z before `turn`. */
function postSign(f: Fittings, x: number, z: number, turn: number): void {
  const mark = f.vertexCount;
  f.plain(BRASS, POLISHED, (b) => {
    latheInto(b, FOOT, { segments: 13 });
    latheInto(b, new ProfilePen(0, 0.04).to(0.034, 0.04).to(0.02, 0.085).to(0.018, 1.12).to(0, 1.13).open(), { segments: 8 });
  });
  f.board(QUEUE, tilt(0, 1.22, 0.03, 0.2), 0.32, 0.24, 0.018, BRASS, POLISHED);
  f.move(mark, at(x, MAIN, z, turn));
}

/** A framed board on a slim steel stand, facing +Z before `turn` (P1, beside the north-east pier). */
function standSign(f: Fittings, k: number, x: number, z: number, turn: number): void {
  const cell = STANDS[k];
  if (cell === undefined) return;
  const mark = f.vertexCount;
  f.plain('#cbbfa8', STEEL, (b) => {
    latheInto(b, new ProfilePen(0, 0).to(0.19, 0).to(0.19, 0.01).to(0.03, 0.018).to(0.016, 0.03).to(0.016, 1.3).to(0, 1.31).open(), { segments: 14 });
  });
  const place = tilt(0, 1.52, 0.04, 0.12);
  f.board(cell, place, 0.6, 0.75, 0.02, '#cbbfa8', STEEL);
  f.plain('#d6cbb8', STEEL, (b) => {
    const from = b.vertexCount;
    for (const s of [-1, 1]) {
      b.box([s > 0 ? 0.3 : -0.316, -0.391, -0.022], [s > 0 ? 0.316 : -0.3, 0.391, 0.008]);
      b.box([-0.3, s > 0 ? 0.375 : -0.391, -0.022], [0.3, s > 0 ? 0.391 : -0.375, 0.008]);
    }
    b.transform(from, place);
  });
  f.move(mark, at(x, MAIN, z, turn));
}

/** An oak bench on two dark steel frames, along X. */
function bench(f: Fittings, x: number, z: number): void {
  const mark = f.vertexCount;
  const half = 1.1;
  f.plain('#9a7046', { rough: 0.5 }, (b) => {
    for (const [z0, z1] of [[-0.225, -0.08], [-0.0725, 0.0725], [0.08, 0.225]] as const) b.box([-half, 0.4, z0], [half, 0.45, z1]);
  });
  f.plain('#2b2a29', SATIN, (b) => {
    for (const s of [-1, 1]) {
      const c = s * (half - 0.28);
      b.box([c - 0.03, 0.37, -0.21], [c + 0.03, 0.4, 0.21]);
      b.box([c - 0.03, 0, -0.21], [c + 0.03, 0.37, -0.18]);
      b.box([c - 0.03, 0, 0.18], [c + 0.03, 0.37, 0.21]);
    }
  });
  f.move(mark, at(x, MAIN, z));
}

/** A litter bin, its back to a wall and its middle door toward +Z: three steel doors under a dark hood with two white lids (P1, under the tablet). */
function bin(f: Fittings, place: THREE.Matrix4): void {
  const mark = f.vertexCount;
  /** The bin's plan, `set` in from its sides, between two heights. */
  const solid = (b: MeshBuilder, set: number, y0: number, y1: number): void => {
    const [wide, front, deep] = [0.5 - set * 1.5, 0.235 - set * 0.8, 0.6 - set];
    risen(b, [[-wide, 0], [-front, deep], [front, deep], [wide, 0]], [[0, y0], [0, y1]]);
  };
  f.plain('#1f1e1d', SATIN, (b) => { solid(b, 0.03, 0, 0.62); });
  f.plain('#b3b0ab', STEEL, (b) => {
    // The doors stand a finger proud of the dark carcass, with a gap at every corner.
    const doors = [[[-0.485, 0.02], [-0.25, 0.57]], [[-0.215, 0.6], [0.215, 0.6]], [[0.25, 0.57], [0.485, 0.02]]] as const;
    for (const [[x0, z0], [x1, z1]] of doors) {
      const l = Math.hypot(x1 - x0, z1 - z0);
      const [nx, nz] = [(z0 - z1) / l, (x1 - x0) / l];
      risen(b, [[x0 - nx * 0.04, z0 - nz * 0.04], [x0, z0], [x1, z1], [x1 - nx * 0.04, z1 - nz * 0.04]], [[0, 0.06], [0, 0.6]]);
    }
  });
  f.plain('#2a2826', SATIN, (b) => { solid(b, 0, 0.62, 0.8); });
  f.plain('#e4e2dc', SATIN, (b) => { for (const s of [-1, 1]) b.box([s * 0.15 - 0.1, 0.8, 0.16], [s * 0.15 + 0.1, 0.815, 0.4]); });
  f.move(mark, place);
}

const NORTH_FACE = Math.PI / 2;
const SOUTH_FACE = -Math.PI / 2;

/** The hanging signs at both ends, between the first two columns and the last two, a hand's length nearer the nave than their middles: right under the architrave at the north (P2), lower and smaller at the south (interior-images.md #157). */
function hangingSigns(f: Fittings): void {
  const middle = (k: number): number => ((END_COLUMNS[k] ?? NAVE_MID_Z) + (END_COLUMNS[k + 1] ?? NAVE_MID_Z)) / 2;
  for (const [s, cells, w, h, drop] of [[1, NORTH_SIGNS, 1.8, 1.52, 0.07], [-1, SOUTH_SIGNS, 1.66, 1.47, 0.22]] as const) {
    cells.forEach((cell, k) => {
      const mark = f.vertexCount;
      f.board(cell, new THREE.Matrix4().makeTranslation(0, -h / 2, 0.02), w, h, 0.04, '#e9e6de', DULL);
      f.plain('#77736b', STEEL, (b) => {
        b.box([-w / 2 - 0.02, -0.012, -0.032], [w / 2 + 0.02, 0.025, 0.032]);
        for (const x of [-0.7, 0.7]) b.box([x - 0.006, 0.02, -0.006], [x + 0.006, drop + 0.02, 0.006]);
      });
      // Seen from the nave the first sign is on the left: the west at the north end, the east at the south.
      f.move(mark, at(s * (END_COLUMN_X - 0.17), COLUMN_TOP - drop, middle(s > 0 ? 2 * k : 2 - 2 * k), s > 0 ? SOUTH_FACE : NORTH_FACE));
    });
  }
}

/** On the end walls: the clock (P2, left of the doors), the plans of the building and a red cabinet (P1). */
function wallThings(f: Fittings): void {
  const skin = HALL_X - 0.02;
  const [y, z] = [Y(2.8), -24.165];
  f.dial(CLOCK, at(skin - 0.05, y, z, SOUTH_FACE), 0.225, 0.05, 24, '#cfcabf', SATIN);
  f.plain('#cfcabf', SATIN, (b) => {
    const mark = b.vertexCount;
    latheInto(b, new ProfilePen(0.218, 0.052).to(0.218, 0).to(0.238, 0).to(0.238, 0.058).to(0.225, 0.062).close(), { segments: 24 });
    b.transform(mark, at(skin, y, z, SOUTH_FACE).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  });
  const south = (h: number, v: number): THREE.Matrix4 => at(-skin + 0.03, Y(h), v, NORTH_FACE);
  f.board(PLAN, south(1.69, -22.405), 2.47, 1.26, 0.03, '#d9d6ce', DULL);
  const coats = STANDS[2];
  if (coats !== undefined) f.board(coats, south(2, -23.92), 0.5, 0.625, 0.03, '#d9d6ce', DULL);
  f.plain('#a51a18', DULL, (b) => { b.box([-skin, Y(1.16), -13.2], [-skin + 0.1, Y(2.09), -12.92], ['-x']); });
  // The dark behind the gratings' holes.
  for (const place of GRATINGS) {
    const mark = f.vertexCount;
    f.plain('#1d1915', { rough: 0.95 }, (b) => { b.box([-GRATING.half + 0.05, GRATING.foot + 0.02, -0.01], [GRATING.half - 0.05, GRATING.head - 0.02, 0.008], ['-z']); });
    f.move(mark, place);
  }
}

/** The banner in the way to the shop, its small sign on the jamb beside it (P1), and the tablets of names on the south-east pier with a bin before them. */
function atThePiers(f: Fittings): void {
  const mouth = WEST.z + WEST.out * (EDGE_SET + 0.4);
  const [x, w, h] = [12.35, 1.58, 1.62];
  f.board(SHOP, at(x, COLUMN_TOP - 0.03 - h / 2, mouth), w, h, 0.012, '#a51a18', DULL);
  f.plain('#77736b', STEEL, (b) => { b.box([x - w / 2 - 0.03, COLUMN_TOP - 0.045, mouth - 0.02], [x + w / 2 + 0.03, COLUMN_TOP - 0.015, mouth + 0.008]); });
  f.board(SHOP_PLATE, at(11.465, Y(1.567), mouth, NORTH_FACE), 0.52, 0.33, 0.03, '#cf1f1c', DULL);
  const [side, face] = [PIER_X[1] + PIER.nave, EAST.z];
  const z = face - PIER.proud / 2;
  f.board(TABLET, at(side + 0.035, Y(2.3), z, NORTH_FACE), 0.87, 1.92, 0.04, '#ddd5c4', DULL);
  f.board(TABLET, at((side + PIER_X[1] + PIER.arm) / 2, Y(2.42), face - 0.035, Math.PI), 0.87, 1.92, 0.04, '#ddd5c4', DULL);
  bin(f, at(side + 0.005, MAIN, z, NORTH_FACE));
}

/** Cupboards for coats against the painted wall behind the north-east pier, 2.1 m high: a door over a drawer over another door in every 0.7 m (P1, through the opening beside the queue). */
function cupboards(f: Fittings): void {
  const [wall, deep] = [PIER_X[2] + CROSS.half, 0.58];
  const from = EAST.z + PIER.depth + 0.12;
  f.plain('#6e655e', SATIN, (b) => { b.box([wall, MAIN, from], [wall + deep - 0.02, Y(2.1), from + 3.5]); });
  f.plain('#b3a8a0', SATIN, (b) => {
    for (let k = 0; k < 5; k++) {
      for (const [y0, y1] of [[0.08, 0.685], [0.7, 1.03], [1.045, 2.1]] as const) b.box([wall + deep - 0.02, Y(y0), from + 0.7 * k + 0.006], [wall + deep, Y(y1), from + 0.7 * k + 0.694], ['-x']);
    }
  });
}

/**
 * The curtain before the north-east corner (P2): taupe cloth gathered on a rail, in pleats of 8 to 26 cm with broad ridges and narrow dark hollows, which deepen and
 * wander on their way down, on a flat back.
 */
function curtain(f: Fittings): void {
  const { x, z, end, height } = CURTAIN;
  const [r, arc] = [0.3, 0.15 * Math.PI];
  const lengths = [HALL_X - 0.0215 - x - r, arc, end + 0.01 - z - r] as const;
  /** The place `s` along the rail and the way to the nave there. */
  const rail = (s: number): readonly [number, number, number, number] => {
    if (s <= lengths[0]) return [HALL_X - 0.0215 - s, z, 0, -1];
    if (s >= lengths[0] + arc) return [x, z + r + s - lengths[0] - arc, -1, 0];
    const a = (s - lengths[0]) / r;
    return [x + r - r * Math.sin(a), z + r - r * Math.cos(a), -Math.sin(a), -Math.cos(a)];
  };
  const [random, whole] = [seededRandom(2025), lengths[0] + lengths[1] + lengths[2]];
  const lines: { readonly s: number; readonly out: number; readonly deep: number; readonly high: number }[] = [];
  for (let s = 0; s < whole - 0.07;) {
    const wide = 0.08 + 0.18 * random() ** 1.6;
    const [deep, high] = [0.35 + 3.4 * wide * (0.7 + 0.6 * random()), 0.2 + 0.6 * random()];
    for (const [t, out] of [[0, 0.7], [0.24, 1], [0.48, 0.7], [0.76, -1]] as const) if (s + t * wide < whole - 0.01) lines.push({ s: s + t * wide, out, deep, high });
    s += wide;
  }
  lines.push({ s: whole, out: 0, deep: 1, high: 1 });
  const row = (y: number, depth: (line: { readonly deep: number; readonly high: number }) => number, back = false): THREE.Vector3[] => lines.map((line) => {
    const { s, out } = line;
    const stray = (1 - y / height) * Math.min(1, s / 0.5, (whole - s) / 0.5) * (0.055 * Math.sin(3.7 * s + 0.6) + 0.03 * Math.sin(9.1 * s));
    const [px, pz, nx, nz] = rail(back ? s : s + stray);
    const d = back ? -0.085 : out * depth(line);
    return new THREE.Vector3(px + nx * d, Y(y), pz + nz * d);
  });
  const front = [row(0.015, ({ deep }) => 0.055 * deep), row(1.45, ({ deep }) => 0.05 * deep), row(height - 0.07, ({ deep, high }) => 0.045 * deep * high), row(height, ({ high }) => 0.012 + 0.016 * high)];
  const [backFoot, backTop] = [row(0.015, () => 0, true), row(height, () => 0, true)];
  const shades = lines.map(({ out, deep }) => (out > 0.9 ? 1 : out > 0.5 ? 0.9 : out < -0.5 ? 0.75 - 0.32 * Math.min(1.2, deep) : 0.8));
  f.plain('#98806c', { rough: 0.95 }, (b) => { b.grid(front); }, (k) => {
    const shade = shades[k % lines.length] ?? 1;
    // At the rail the cloth lies nearly flat.
    return k < 2 * lines.length ? shade : (1 + shade) / 2;
  });
  f.plain('#6b5a4c', { rough: 0.95 }, (b) => {
    b.grid([front[3] ?? [], backTop]);
    b.grid([backTop, backFoot]);
    b.grid([backFoot, front[0] ?? []]);
  });
}

/** The queue before the east wall of the north bay: a lane between two uneven rows of posts, closed at its far end, with a sign at each end of it (P1). */
const LANE = { near: { z: NAVE_MID_Z + 5.3, x: [13.92, 15.58, 17.3, 19.1] }, far: { z: NAVE_MID_Z + 6.35, x: [12.8, 15.11, 17.1, 19.05] } } as const;

const furniture = lazy(() => {
  const f = new Fittings();
  for (let k = 0; k < TICKETS.count; k++) kiosk(f, at(kioskX(k), MAIN, TICKETS.base));
  for (const { x, z } of [LANE.near, LANE.far]) {
    x.forEach((px, k) => {
      post(f, px, z);
      const before = x[k - 1];
      if (before !== undefined) rope(f, [before, z], [px, z], 0.12 * (px - before));
    });
  }
  rope(f, [LANE.near.x[0], LANE.near.z], [LANE.far.x[0], LANE.far.z], 0.14);
  postSign(f, 19.6, LANE.near.z + 0.02, NORTH_FACE);
  postSign(f, 12.3, LANE.near.z + 0.3, 0);
  // Two boards stand before the north-east pier (P1), one by the desk's way to the coats.
  standSign(f, 0, 10.64, NAVE_MID_Z + 6.71, NORTH_FACE - 0.25);
  standSign(f, 1, 10.4, NAVE_MID_Z + 6.05, NORTH_FACE - 0.15);
  standSign(f, 2, -11.05, -24.5, NORTH_FACE + 0.3);
  for (const bx of [-15.2, -19.4]) for (const side of [EAST, WEST]) bench(f, bx, side.z + side.out * EDGE_SET - side.out * 0.62);
  hangingSigns(f);
  wallThings(f);
  atThePiers(f);
  cupboards(f);
  curtain(f);
  pharaoh(f);
  return f.build();
});

/** Mats: long runners down the east side of the nave, one across each opening toward the doors, and a dark one inside the doors (P1). Each has a darker bound edge. */
const mats = lazy(() => {
  const p = new Painted();
  const mat = (x0: number, x1: number, z0: number, z1: number, colour: string, thick = 0.009): void => {
    const c = new THREE.Color(colour);
    const e = 0.035;
    p.paint(c, (b) => { b.box([x0 + e, MAIN, z0 + e], [x1 - e, MAIN + thick, z1 - e]); });
    p.paint(c.clone().multiply(dust(0.4)), (b) => {
      b.box([x0, MAIN, z0], [x1, MAIN + thick - 0.002, z0 + e]);
      b.box([x0, MAIN, z1 - e], [x1, MAIN + thick - 0.002, z1]);
      b.box([x0, MAIN, z0 + e], [x0 + e, MAIN + thick - 0.002, z1 - e]);
      b.box([x1 - e, MAIN, z0 + e], [x1, MAIN + thick - 0.002, z1 - e]);
    });
  };
  mat(3.9, 11.25, -13.28, -11.82, '#9a865c');
  mat(-11, -3.75, -13.28, -11.82, '#9a865c');
  // Between the columns they stop short of the bases.
  for (const x of [-2.42, 0, 2.42]) mat(x - 0.68, x + 0.68, -10.9, -7.75, '#6d6a6c');
  mat(-3.25, 3.25, -3.05, ENTRANCE_DOOR_Z - 0.3, '#3c3a38', 0.005);
  return p.build();
});

export function lobby(kit: Kit): void {
  const here = at(0, 0, 0);
  kit.add(furniture(), print, here);
  kit.add(mats(), hall.mat, here);
}
