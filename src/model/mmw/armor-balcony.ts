/**
 * The limestone of the Arms and Armor Court: the two balcony fronts over their column pairs, and the cases of the six doors in the long walls, with their
 * scrolled consoles (docs/research/interior-images.md #P7, #77 and #78). The limestone reads 0.55 of the walls' light in #78, and warmer. No photograph
 * shows the south balcony, which is given the north one's front.
 */
import { Matrix4 } from 'three';

import { AXIS_Z, COURT_X0, COURT_X1, DOOR_HALF, DOOR_TOP, DOORS_X, FLOOR, FRONT_NORTH, FRONT_SOUTH, middles, up, WALL_EAST, WALL_HALF, WALL_WEST } from './armor-dims.js';
import { write } from './armor-letters.js';
import { Pen, section, tone } from './armor-mesh.js';
import type { P2, P3 } from './armor-mesh.js';
import { ORNAMENT } from './armor-relief.js';
import { strip, wallSkin } from './armor-strip.js';
import { PLASTER } from './armor-vault.js';

export const LIMESTONE = tone('#c0b29f');
const INCISED = tone('#8f8271');
const PAINTED = tone('#2f2c29');
const LINING = tone('#8f7d6b');

/** The columns' height, up to the beam's soffit. */
export const COLUMN_TOP = up(5.5);
/** From the beam's soffit to the plinth's top: two fasciae, a frieze for the lettering, dentils, a cornice and the balusters' plinth. */
const front = section([
  [-0.75, 0], [0, 0], [0, 0.22], [0.02, 0.22], [0.02, 0.4], [0.06, 0.46], [0.06, 0.5], [0.01, 0.5], [0.01, 0.97], [0.05, 1.01], [0.05, 1.05], [0.04, 1.05], [0.04, 1.2],
  [0.15, 1.2], [0.2, 1.28], [0.32, 1.3], [0.32, 1.4], [0.39, 1.51], [0.39, 1.55], [0.03, 1.55], [0.03, 1.79], [-0.4, 1.79], [-0.4, 1.34], [-0.75, 1.34],
], { 4: ORNAMENT.leaves, 11: ORNAMENT.dentils, 13: ORNAMENT.eggs });
const rail = section([[-0.3, 0], [-0.03, 0], [-0.03, 0.03], [0.02, 0.06], [0.05, 0.1], [0.05, 0.14], [0.03, 0.17], [-0.36, 0.17], [-0.38, 0.14], [-0.38, 0.1], [-0.35, 0.06], [-0.3, 0.03]]);
const PLINTH = COLUMN_TOP + 1.79;
const BALUSTER = 0.62;
/** Pedestals over the piers and the columns, from the axis. */
const PEDESTALS: readonly number[] = [-6.2, -4.09, -1.45, 1.43, 4.2, 6.2];
/** The piers either side of the opening, and the half pilasters in the corners. */
const PIERS = [[-4.09, 0.32], [4.2, 0.32], [-6.22, 0.14], [6.22, 0.14]] as const;

/** An urn between two square blocks, seen from the floor 7 m below or across the court. */
const baluster = (): Pen => {
  const pen = new Pen().use(LIMESTONE);
  const [r, h] = [0.1, BALUSTER];
  pen.box(-r, 0, -r, r, 0.11 * h, r, 'y');
  pen.box(-r, 0.9 * h, -r, r, h, r, 'Y');
  pen.lathe([[0.94, 0.11], [0.47, 0.244], [0.74, 0.31], [0.6, 0.365], [1, 0.475], [0.49, 0.755], [0.81, 0.9]].map(([a = 0, b = 0]): P2 => [a * r, b * h]), 6, 65);
  return pen;
};

export function balcony(pen: Pen, north: boolean): void {
  const x = north ? FRONT_NORTH : FRONT_SOUTH;
  const path: P2[] = north ? [[x, WALL_WEST], [x, WALL_EAST]] : [[x, WALL_EAST], [x, WALL_WEST]];
  pen.use(LIMESTONE).run(path, COLUMN_TOP, front);
  pen.run(path, PLINTH + BALUSTER, rail);
  // What follows is drawn facing +Z about the balcony's middle and turned to face the court.
  const turn = new Matrix4().makeRotationY(north ? -Math.PI / 2 : Math.PI / 2).setPosition(x, 0, AXIS_Z);
  pen.at(turn);
  for (const a of PEDESTALS) pen.box(a - 0.2, PLINTH, -0.37, a + 0.2, PLINTH + BALUSTER, 0, 'yY');
  const urn = baluster();
  PEDESTALS.forEach((a, k) => {
    const b = PEDESTALS[k + 1];
    if (b === undefined) return;
    for (const c of middles(a + 0.2, b - 0.2, Math.round((b - a - 0.4) / 0.31))) pen.join(urn, turn.clone().multiply(new Matrix4().setPosition(c, PLINTH, -0.18)));
  });
  for (const [a, half] of PIERS) {
    pen.box(a - half, FLOOR + 0.24, -0.44, a + half, COLUMN_TOP - 0.3, -0.02, 'yYz');
    pen.box(a - half - 0.05, FLOOR - 0.03, -0.44, a + half + 0.05, FLOOR + 0.16, 0.05, 'yz');
    pen.box(a - half - 0.025, FLOOR + 0.16, -0.44, a + half + 0.025, FLOOR + 0.24, 0.02, 'yz');
    pen.box(a - half - 0.02, COLUMN_TOP - 0.3, -0.44, a + half + 0.02, COLUMN_TOP - 0.24, 0.01, 'z');
    pen.box(a - half, COLUMN_TOP - 0.24, -0.44, a + half, COLUMN_TOP - 0.12, -0.02, 'yYz');
    pen.box(a - half - 0.05, COLUMN_TOP - 0.12, -0.44, a + half + 0.05, COLUMN_TOP, 0.05, 'z');
  }
  // The wall between each pier and the corner is the end partition's: a plaster skin before it.
  pen.use(PLASTER);
  for (const [a, b] of [[-WALL_HALF, -4.09], [4.2, WALL_HALF]] as const) pen.face([[a, FLOOR - 0.03, -0.19], [b, FLOOR - 0.03, -0.19], [b, COLUMN_TOP, -0.19], [a, COLUMN_TOP, -0.19]]);
  pen.at(null);
  pen.use(INCISED);
  write(pen, wallSkin(x + (north ? -0.01 : 0.01), AXIS_Z, north ? '-x' : '+x'), 'ARMS AND ARMOR', 0, COLUMN_TOP + 0.6, 0.24);
}

/** The case round a door: three fasciae and a bead, from the opening outward. */
const architrave = section([[0.32, 0], [0.32, 0.1], [0.27, 0.1], [0.25, 0.075], [0.14, 0.075], [0.14, 0.05], [0.02, 0.05], [0, 0.03], [0, -0.04]], { 2: ORNAMENT.beads }, false);
const panel = section([[0.05, 0], [0.05, 0.02], [0.02, 0.02], [0, 0]], {}, false);
/** The cornice over a door, 0.4 m high: leaves, dentils, a corona and a cyma. */
const hood = section([
  [-0.3, 0], [0.01, 0], [0.04, 0.05], [0.05, 0.05], [0.05, 0.13], [0.09, 0.13], [0.13, 0.17], [0.2, 0.18], [0.2, 0.27], [0.23, 0.3], [0.28, 0.36], [0.28, 0.4], [-0.3, 0.4],
], { 1: ORNAMENT.leaves, 3: ORNAMENT.dentils, 5: ORNAMENT.eggs });

/** A console's side (#104): a large curl under the cornice, narrowing to a small one 0.7 m below; metres out from the wall and down from its top. */
const console: readonly P2[] = [
  [0, -0.735], [0.045, -0.742], [0.088, -0.728], [0.113, -0.69], [0.108, -0.645], [0.086, -0.605], [0.075, -0.555], [0.083, -0.495], [0.112, -0.43], [0.158, -0.37], [0.206, -0.31],
  [0.242, -0.245], [0.254, -0.175], [0.24, -0.11], [0.203, -0.065], [0.16, -0.045],
];
/** Across its front: a flat border each side of a sunk roll; metres from one cheek, and down from the face. */
const FACE: readonly P2[] = [[0, 0], [0.03, 0], [0.042, 0.016], [0.11, 0], [0.178, 0.016], [0.19, 0], [0.22, 0]];
/** One console, its top at the origin and its cheeks 0.11 m either side of it, its back on z = 0. */
function scrolled(pen: Pen): void {
  const wide = 0.22;
  pen.at(new Matrix4().makeRotationY(-Math.PI / 2).setPosition(wide / 2, 0, 0));
  pen.skin(console.length - 1, FACE.length - 1, (i, j) => {
    const [x, y] = console[i] ?? [0, 0];
    const [a, b] = [console[Math.max(0, i - 1)] ?? [0, 0], console[Math.min(console.length - 1, i + 1)] ?? [0, 0]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [z, sunk] = FACE[j] ?? [0, 0];
    return [Math.max(0, x - (sunk * (b[1] - a[1])) / l), y + (sunk * (b[0] - a[0])) / l, z];
  });
  pen.board([...console, [0, -0.045]], 0, wide, 'fb');
  pen.box(0, -0.045, -0.008, 0.25, 0, wide + 0.008, 'xY');
  // The curls on its cheeks: a raised thread winding in to an eye.
  for (const z of [0, wide]) {
    const s = z > 0 ? 1 : -1;
    const wound = (x: number, y: number, r: number, turns: number, steps: number, thread: number): void => {
      pen.tube(Array.from({ length: steps + 1 }, (_, k) => {
        const [angle, q] = [Math.PI * (0.72 - (2 * turns * k) / steps), r * (1 - (0.72 * k) / steps)];
        return [x + q * Math.cos(angle), y + q * Math.sin(angle), z + 0.002 * s] as const;
      }), thread, 3);
      const eye = pen.vertex(x, y, z + 0.014 * s, 0, 0, s);
      const rim = Array.from({ length: 7 }, (_, k) => pen.vertex(x + 0.26 * r * Math.cos((2 * Math.PI * k) / 7), y + 0.26 * r * Math.sin((2 * Math.PI * k) / 7), z, Math.cos((2 * Math.PI * k) / 7), Math.sin((2 * Math.PI * k) / 7), s));
      rim.forEach((a, k) => {
        const b = rim[(k + 1) % 7] ?? a;
        if (s > 0) pen.tri(eye, a, b);
        else pen.tri(eye, b, a);
      });
    };
    wound(0.135, -0.18, 0.108, 1.3, 11, 0.011);
    wound(0.066, -0.69, 0.04, 0.8, 5, 0.007);
  }
  pen.at(null);
}

/** A door's case, facing +Z about its opening's foot. */
function doorCase(pen: Pen): void {
  const skin = wallSkin(0, 0, '+z');
  const top = DOOR_TOP - FLOOR;
  pen.use(LIMESTONE);
  strip(pen, skin, [[DOOR_HALF, 0], [DOOR_HALF, top], [-DOOR_HALF, top], [-DOOR_HALF, 0]], architrave);
  const [lower, upper] = [top + 0.32, top + 0.65];
  const half = DOOR_HALF + 0.32;
  pen.box(-half, lower, 0, half, upper, 0.05, 'zyY');
  strip(pen, wallSkin(0, 0.05, '+z'), [[-half + 0.08, upper - 0.05], [half - 0.08, upper - 0.05], [half - 0.08, lower + 0.05], [-half + 0.08, lower + 0.05]], panel, true);
  const one = new Pen().use(LIMESTONE);
  scrolled(one);
  for (const s of [-1, 1]) {
    const a = s * (half + 0.13);
    pen.box(a - 0.14, upper - 0.8, 0, a + 0.14, upper, 0.014, 'zY');
    pen.join(one, new Matrix4().makeTranslation(a, upper, 0.012));
  }
  // The way through the wall is lined with sunk panels, the colour of the case and in its shade (#104).
  pen.use(LINING);
  for (const s of [-1, 1]) {
    const [x, deep] = [s * (DOOR_HALF - 0.004), 0.46];
    const corners: P3[] = [[x, 0, 0], [x, 0, -deep], [x, top, -deep], [x, top, 0]];
    pen.face(s > 0 ? corners.reverse() : corners);
    const board = (y0: number, y1: number, z0: number, z1: number, hidden: string): void => {
      pen.box(Math.min(x, x - s * 0.014), y0, z0, Math.max(x, x - s * 0.014), y1, z1, (s > 0 ? 'X' : 'x') + hidden);
    };
    board(0, top, -0.09, 0, 'yYZ');
    board(0, top, -deep, -deep + 0.09, 'yY');
    for (const [y0, y1, hidden] of [[0, 0.22, 'yzZ'], [1.0, 1.14, 'zZ'], [top - 0.16, top, 'YzZ']] as const) board(y0, y1, -deep + 0.09, -0.09, hidden);
  }
  const w = half + 0.32;
  pen.run([[-w, 0], [-w, 0.27], [w, 0.27], [w, 0]], upper, hood);
}

/** The six doors' cases, and the court's name on the east wall (#78). */
export function doorCases(pen: Pen): void {
  const one = new Pen();
  doorCase(one);
  for (const x of DOORS_X) {
    pen.join(one, new Matrix4().setPosition(x, FLOOR, WALL_WEST));
    pen.join(one, new Matrix4().makeRotationY(Math.PI).setPosition(x, FLOOR, WALL_EAST));
  }
  pen.use(PAINTED);
  const east = wallSkin(0, WALL_EAST, '-z');
  write(pen, east, 'ARMS AND ARMOR', -74.9, up(5.99), 0.17);
  write(pen, east, 'COURT', -74.9, up(5.7), 0.17);
}

/** The columns' places, two in each opening (map). */
export const COLUMNS: readonly (readonly [number, number])[] = [COURT_X0 + 0.02, COURT_X1 - 0.01].flatMap((x) => [-80.85, -77.97].map((z) => [x, z] as const));
