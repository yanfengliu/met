/**
 * What makes the Great Hall a working lobby (P1, Daderot 2020, from the north balcony; P2, TheCatalyst31 2025, from the floor): five ticket kiosks along the
 * west wall, a queue between brass posts and black ropes on the east, signs on stands and hanging between the end columns, benches, bins under a tablet
 * of names, a clock and plans on the terracotta walls, and mats from the doors. All of it is one mesh in ./hall-print.ts's material, the mats another.
 * The middle of the nave, the way in from the doors and the way round the desk stay clear (src/model/hunt/routes.ts).
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import type { MeshBuilder} from '../lib/index.js';
import { ProfilePen, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { ENTRANCE_DOOR_Z } from './arches.js';
import { HALL_X, MAIN, NAVE_MID_Z, PIER_X } from './dims.js';
import { dust, lazy, Painted, plate } from './hall-build.js';
import { tube } from './hall-carving.js';
import { COLUMN_TOP, EAST, EDGE_SET, END_COLUMN_X, END_COLUMNS, PIER, WEST } from './hall-dims.js';
import { hall } from './hall-materials.js';
import { CLOCK, Fittings, NORTH_SIGNS, PLAN, print, QUEUE, SCREEN, SHOP, SHOP_PLATE, SOUTH_SIGNS, STANDS, TABLET, type Stuff } from './hall-print.js';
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
  const lean = Math.atan2(0.05, 0.9);
  const side: readonly V2[] = [[-0.13, 0.015], [0.12, 0.015], [0.12, 0.93], [0.07, 1.83], [0.045, 1.87], [-0.13, 1.87]];
  f.plain(BLACK, SATIN, (b) => {
    const from = b.vertexCount;
    plate(b, side, [], -0.23, 0.23);
    // The side view's x is depth: turn it to face +Z.
    b.transform(from, new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    b.box([-0.33, 0, -0.32], [0.33, 0.016, 0.42]);
  });
  const face = (y: number): number => 0.12 - ((y - 0.93) * 0.05) / 0.9;
  f.plain('#0c0c0d', { rough: 0.2 }, (b) => {
    const from = b.vertexCount;
    b.box([-0.2, -0.36, -0.01], [0.2, 0.36, 0.006]);
    b.transform(from, tilt(0, 1.42, face(1.42), lean));
  });
  f.board(SCREEN, tilt(0, 1.42, face(1.42) + 0.0095, lean), 0.352, 0.626, 0.004, '#0c0c0d', SATIN);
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
    latheInto(b, FOOT, { segments: 18 });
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
    latheInto(b, FOOT, { segments: 18 });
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

/** A litter bin: a rounded steel front under a dark hood with a slot, facing +Z (P1, under the tablet). */
function bin(f: Fittings, place: THREE.Matrix4): void {
  const mark = f.vertexCount;
  const outline = (r: number, d: number): V2[] => Array.from({ length: 9 }, (_, k): V2 => {
    const t = (k / 8 - 0.5) * 1.9;
    return [(r * Math.sin(t)) / Math.sin(0.95), (d * (Math.cos(t) - Math.cos(0.95))) / (1 - Math.cos(0.95)) + 0.24];
  });
  const solid = (b: MeshBuilder, r: number, d: number, y0: number, y1: number): void => {
    const from = b.vertexCount;
    plate(b, [...outline(r, d), [r, 0], [-r, 0]], [], y0, y1);
    // The plan's (x, z) lies in the plate's plane and its thickness is the height.
    b.transform(from, new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1, -1, 1)));
  };
  f.plain('#a8a5a0', STEEL, (b) => { solid(b, 0.25, 0.13, 0.05, 0.74); });
  f.plain('#1f1e1d', SATIN, (b) => {
    solid(b, 0.23, 0.12, 0, 0.05);
    solid(b, 0.225, 0.1, 0.74, 0.86);
  });
  f.plain('#3b3835', SATIN, (b) => { solid(b, 0.255, 0.135, 0.86, 0.93); });
  f.move(mark, place);
}

const NORTH_FACE = Math.PI / 2;
const SOUTH_FACE = -Math.PI / 2;

/** The hanging signs under the architrave at both ends, between the first two columns and the last two (P1, P2), a hand's length nearer the nave than their middles. */
function hangingSigns(f: Fittings): void {
  const middle = (k: number): number => ((END_COLUMNS[k] ?? NAVE_MID_Z) + (END_COLUMNS[k + 1] ?? NAVE_MID_Z)) / 2;
  for (const [s, cells, w, h] of [[1, NORTH_SIGNS, 1.85, 1.6], [-1, SOUTH_SIGNS, 1.9, 1.3]] as const) {
    cells.forEach((cell, k) => {
      const mark = f.vertexCount;
      f.board(cell, new THREE.Matrix4().makeTranslation(0, -h / 2, 0.02), w, h, 0.04, '#e9e6de', DULL);
      f.plain('#77736b', STEEL, (b) => {
        b.box([-w / 2 - 0.02, -0.012, -0.032], [w / 2 + 0.02, 0.025, 0.032]);
        for (const x of [-0.7, 0.7]) b.box([x - 0.006, 0.02, -0.006], [x + 0.006, 0.09, 0.006]);
      });
      // Seen from the nave the first sign is on the left: the west at the north end, the east at the south.
      f.move(mark, at(s * (END_COLUMN_X - 0.17), COLUMN_TOP - 0.07, middle(s > 0 ? 2 * k : 2 - 2 * k), s > 0 ? SOUTH_FACE : NORTH_FACE));
    });
  }
}

/** On the end walls: the clock (P2: left of the doors, 3.3 m up), the plans of the building and a red panel (P1). */
function wallThings(f: Fittings): void {
  const skin = HALL_X - 0.02;
  f.dial(CLOCK, at(skin - 0.06, Y(3.3), -25.05, SOUTH_FACE), 0.245, 0.06, 28, '#2a2826', SATIN);
  f.plain('#2a2826', SATIN, (b) => {
    const mark = b.vertexCount;
    latheInto(b, new ProfilePen(0.236, 0.062).to(0.236, 0.0).to(0.268, 0.0).to(0.272, 0.05).to(0.262, 0.074).to(0.245, 0.074).close(), { segments: 28 });
    b.transform(mark, at(skin, Y(3.3), -25.05, SOUTH_FACE).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  });
  const south = (y: number, z: number): THREE.Matrix4 => at(-skin + 0.03, Y(y), z, NORTH_FACE);
  f.board(PLAN, south(2.05, -24.66), 1.63, 1.05, 0.03, '#d9d6ce', DULL);
  const coats = STANDS[2];
  if (coats !== undefined) f.board(coats, south(2.05, -25.96), 0.84, 1.05, 0.03, '#d9d6ce', DULL);
  f.board(SHOP, south(1.72, -11.42), 0.6, 1.37, 0.03, '#a51a18', DULL);
}

/** The banner in the way to the shop, its small sign on the jamb beside it (P1), and the tablet of names on the south-east pier over two bins. */
function atThePiers(f: Fittings): void {
  const mouth = WEST.z + WEST.out * (EDGE_SET + 0.45);
  f.board(SHOP, at(12.42, COLUMN_TOP - 1.42, mouth), 1.18, 2.7, 0.012, '#a51a18', DULL);
  f.plain('#77736b', STEEL, (b) => { b.box([11.79, COLUMN_TOP - 0.075, mouth - 0.02], [13.05, COLUMN_TOP - 0.045, mouth + 0.008]); });
  f.board(SHOP_PLATE, at(11.312, Y(1.675), mouth + 0.15, NORTH_FACE), 0.54, 0.35, 0.022, '#cf1f1c', DULL);
  const pier = PIER_X[1] + PIER.nave;
  const z = EAST.z - PIER.proud / 2;
  f.board(TABLET, at(pier + 0.035, Y(2.42), z, NORTH_FACE), 0.94, 1.5, 0.05, '#ddd5c4', DULL);
  for (const s of [-1, 1]) bin(f, at(pier + 0.16, MAIN, z + s * 0.26, NORTH_FACE));
}

/** The queue along the east wall of the north bay: a lane between two rows of posts, closed at its far end, with a sign at each end of it (P1). */
const LANE = { near: -11.3, far: -10.15, from: 12.7, pitch: 1.75, count: 4 } as const;

const furniture = lazy(() => {
  const f = new Fittings();
  for (let k = 0; k < 5; k++) kiosk(f, at(13.75 + 1.15 * k, MAIN, WEST.z + WEST.out * EDGE_SET + 0.62));
  const x = (k: number): number => LANE.from + LANE.pitch * k;
  for (const z of [LANE.near, LANE.far]) {
    for (let k = 0; k < LANE.count; k++) {
      post(f, x(k), z);
      if (k > 0) rope(f, [x(k - 1), z], [x(k), z]);
    }
  }
  rope(f, [x(0), LANE.near], [x(0), LANE.far], 0.12);
  postSign(f, x(LANE.count - 1) + 0.45, LANE.near + 0.02, NORTH_FACE);
  postSign(f, x(0) - 0.5, LANE.near, 0);
  // Two boards stand in the corner of the north-east pier (P1), one by the desk's way to the coats.
  standSign(f, 0, 10.62, -10.02, NORTH_FACE - 0.25);
  standSign(f, 1, 10.86, -10.78, NORTH_FACE - 0.15);
  standSign(f, 2, -11.05, -24.5, NORTH_FACE + 0.3);
  for (const bx of [-15.2, -19.4]) for (const side of [EAST, WEST]) bench(f, bx, side.z + side.out * EDGE_SET - side.out * 0.62);
  hangingSigns(f);
  wallThings(f);
  atThePiers(f);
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
  mat(3.9, 11.2, -12.65, -11, '#9a865c');
  mat(-11, -3.75, -12.65, -11, '#9a865c');
  // Between the columns they stop short of the plinths.
  for (const [x0, x1] of [[1.82, 2.98], [-0.6, 0.6], [-2.98, -1.82]] as const) mat(x0, x1, -10.6, -7.75, '#6d6a6c');
  mat(-3.25, 3.25, -3.05, ENTRANCE_DOOR_Z - 0.3, '#3c3a38', 0.005);
  return p.build();
});

export function lobby(kit: Kit): void {
  const here = at(0, 0, 0);
  kit.add(furniture(), print, here);
  kit.add(mats(), hall.mat, here);
}
