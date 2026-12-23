/**
 * The Medieval Sculpture Hall's Virgins and Child (../collection/spaces-a.ts), twelve statues of The Met's drawn in two forms: standing, her hip thrown out
 * under the Child on her left arm, a mantle drawn across her in hanging folds, as the French, German, English and Spanish statues of 1275 to 1525 stand; and
 * Claus de Werve's of about 1415 to 1419 (33.23), seated, the Child on her lap over an open book, after docs/research/interior-images.md #72, where it is the
 * hall's middle. Each statue takes its record's height, width and depth and its colour. The mesh has the pose and the deep folds; the lesser folds and the
 * features are the stone's own (../mmw/armor-relief.ts). Heights as shares of the whole, x toward her left, z the way she faces.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { drawn, tone } from '../mmw/armor-mesh.js';
import type { P2, P3, Pen, Tone } from '../mmw/armor-mesh.js';
import { ORNAMENT } from '../mmw/armor-relief.js';

/** What a statue's paint covers. */
interface Paint { readonly gown: Tone; readonly mantle: Tone; readonly lining: Tone; readonly veil: Tone; readonly skin: Tone; readonly hair: Tone; readonly gold: Tone }
const all = (hex: string, gold: string): Paint => {
  const stone = tone(hex);
  return { gown: stone, mantle: stone, lining: tone(hex, 0.6, 0, 0.8), veil: stone, skin: stone, hair: tone(hex, 0.6, 0, 0.8), gold: tone(gold) };
};
/** Bare stone, white here: each statue's own colour is on its instance. A trace of gilding is left on hair and crown. */
const BARE = all('#f4f0e8', '#cdb27a');
/** Wood and stone with their paint worn: a red gown under a blue mantle turned back to its ochre lining. */
const PAINTED: Paint = { gown: tone('#93584a'), mantle: tone('#55626f'), lining: tone('#a58d5c'), veil: tone('#cdc0aa'), skin: tone('#c9a88b'), hair: tone('#7d5a3a'), gold: tone('#b0944f') };
/** #72: the seated Virgin's paint is worn to golden browns, redder on the mantle's outside at her right; her hair is dark. */
const WERVE: Paint = { gown: tone('#86694a'), mantle: tone('#94744e'), lining: tone('#9a5c46'), veil: tone('#b5ab9a'), skin: tone('#d0ab84'), hair: tone('#4a3220'), gold: tone('#7a5735') };

type Row = readonly [y: number, cx: number, cz: number, rx: number, front: number, back: number];
const degrees = (a: number): number => (a * Math.PI) / 180;
const uv = (kind: number, x: number, y: number): P2 => [x, 2 * kind + Math.min(0.98, Math.max(0.02, y))];

/** A body, or a part of one, as rows of half ovals round a wandering middle, `turns` the angles of its columns, 90 the front; `out` lifts a point. */
function body(pen: Pen, rows: readonly Row[], turns: readonly number[], out: (y: number, angle: number, column: number) => number, place: (angle: number, y: number) => P2): void {
  pen.skin(turns.length - 1, rows.length - 1, (i, j) => {
    const { 0: y, 1: cx, 2: cz, 3: rx, 4: front, 5: back } = rows[j] ?? [0, 0, 0, 0, 0, 0];
    const c = Math.cos(degrees(turns[i] ?? 0)), s = Math.sin(degrees(turns[i] ?? 0));
    const o = out(y, turns[i] ?? 0, i);
    return [cx + (rx + o) * c, y, cz + ((s > 0 ? front : back) + o) * s];
  }, false, (i, j) => place(turns[i] ?? 0, rows[j]?.[0] ?? 0));
}

/** A head's front, chin to brow, in a frame with the face's middle at the origin, `r` its half width: the nose and the jaw are the mesh's, the rest the stone's. */
function face(pen: Pen, r: number, across = 8): void {
  const lat = across > 6 ? [-1.25, -0.9, -0.42, -0.1, 0.14, 0.6, 1.05] : [-1.25, -0.8, -0.4, 0.1, 1.05];
  pen.skin(across, lat.length - 1, (i, j) => {
    const a = degrees(105 - (210 * i) / across);
    const b = lat[j] ?? 0;
    const c = Math.cos(b), s = Math.sin(b);
    const nose = i === across / 2 ? (b < -0.3 && b > -0.5 ? 0.2 : b > -0.3 && b < 0 ? 0.13 : 0) : 0;
    const jaw = b < 0 ? 1 - 0.2 * b * b * Math.abs(Math.sin(a)) : 1;
    return [r * jaw * c * Math.sin(a), 1.32 * r * s, 1.12 * r * (1 + nose) * c * Math.cos(a) + (b < 0 ? 0.05 * r : 0)];
  }, true, (i, j) => uv(ORNAMENT.face, (2 * i) / across - 1, ((lat[j] ?? 0) + 1.25) / 2.3));
}

const CURLS = tone('#94714a');
/** The seated Virgin's face, in the same frame: a high forehead, sunk eyes under their lids, a long nose, full lips and a round chin. */
const RISE = [-1.25, -0.96, -0.79, -0.66, -0.55, -0.43, -0.32, -0.15, 0.015, 0.1, 0.23, 0.49, 0.95, 1.5] as const;
const SPAN = [-102, -62, -40, -25, -11, -4, 4, 11, 25, 40, 62, 102] as const;
function features(pen: Pen, r: number): void {
  const bell = (d: number, wide: number): number => Math.exp(-((d / wide) ** 2));
  pen.skin(SPAN.length - 1, RISE.length - 1, (i, j) => {
    const a = degrees(SPAN[i] ?? 0), b = RISE[j] ?? 0;
    const u = Math.sin(a), v = 1.32 * Math.sin(b), c = Math.cos(b);
    const eye = Math.abs(u) - 0.42;
    const down = Math.max(0, Math.min(1, (0.3 - v) / 0.7));
    const nose = v < -0.46 ? 0 : (0.05 + 0.27 * down) * bell(u, 0.1 + 0.07 * down);
    const out = 0.05 * bell(v - 0.32, 0.12) * bell(eye, 0.32) - 0.13 * bell(eye, 0.21) * bell(v - 0.15, 0.15) + 0.07 * bell(eye, 0.15) * bell(v - 0.07, 0.08) + nose
      + 0.07 * bell(u, 0.24) * (bell(v + 0.72, 0.06) + bell(v + 0.86, 0.06)) - 0.04 * bell(u, 0.3) * bell(v + 0.96, 0.05) + 0.09 * bell(u, 0.28) * bell(v + 1.1, 0.12) + 0.04 * bell(Math.abs(u) - 0.55, 0.22) * bell(v + 0.32, 0.3);
    const jaw = b < 0 ? 1 - 0.2 * b * b * Math.abs(u) : 1;
    return [r * jaw * c * u, r * v, r * (1.12 * c * Math.cos(a) + out)];
  }, false, (i, j) => uv(ORNAMENT.face, (SPAN[i] ?? 0) / 105, ((RISE[j] ?? 0) + 1.25) / 2.3));
}

/** Half a cut through her loose hair, from its edge beside the face round to the back; its rows, as [height, how wide against the cut, and that edge's x and z, inside the face's outline so that no light shows between them]. */
const LOCKS: readonly P2[] = [[0, 0.034], [0.062, 0.046], [0.083, 0.036], [0.098, 0.006], [0.092, -0.034], [0.06, -0.064], [0, -0.078]];
const FALL: readonly (readonly [y: number, wide: number, x: number, z: number])[] = [
  [0.121, 0.02, 0, 0.004], [0.066, 0.8, 0, 0.012], [0.054, 0.9, 0.02, 0.022], [0.022, 1, 0.042, 0.024], [-0.012, 1.07, 0.046, 0.018],
  [-0.046, 1.11, 0.031, 0.014], [-0.078, 1.1, 0.03, 0.01], [-0.108, 1.04, 0.05, 0.034], [-0.135, 0.86, 0.052, 0.04],
];
function tresses(pen: Pen, dark: Tone, light: Tone): void {
  const half = LOCKS.length - 1;
  const wave = (i: number, j: number): number => Math.sin(2.4 * j + 1.9 * i);
  pen.skin(2 * half, FALL.length - 1, (i, j) => {
    const side = i <= half ? -1 : 1;
    const k = i <= half ? i : 2 * half - i;
    const { 0: y, 1: wide, 2: edge, 3: near } = FALL[j] ?? [0, 1, 0, 0];
    const { 0: x, 1: z } = LOCKS[k] ?? [0, 0];
    const curl = 1 + (k === 0 ? 0 : 0.055 * wave(i, j));
    return [side * (k === 0 ? edge : x * wide * curl), y + (j * k === 0 ? 0 : 0.004 * wave(i + 1, j)), k === 0 ? near : z * (0.45 + 0.55 * wide) * curl];
  }, false, (i, j) => {
    pen.use(wave(i, j) > 0.25 ? light : dark);
    return uv(ORNAMENT.folds, 1.7 * i + 0.5 * Math.sin(2.1 * j), 0.5);
  });
}

/** How far out the rows of her cloth stand, from the crown down to its edge. */
const CLOTH = [0, 0.62, 0.92, 1.02, 1.07] as const;
/** The pale cloth over the crown of it: low on the brow in scallops, up at the temples, down behind to the shoulders. */
function kerchief(pen: Pen): void {
  const columns = 18;
  pen.skin(columns, 4, (i, j) => {
    const a = (2 * Math.PI * i) / columns;
    const s = Math.sin(a), c = Math.cos(a);
    const edge = c > 0 ? 0.034 + 0.04 * c * c : 0.034 - 0.155 * c * c;
    const out = CLOTH[j] ?? 0, y = j === 0 ? 0.129 : j === 1 ? 0.12 : j === 2 ? 0.098 : j === 3 ? 0.03 + 0.7 * edge : edge;
    const fold = 1 + 0.03 * j * (i % 2 === 0 ? 0.35 : -0.25);
    return [0.083 * out * fold * s, y + (j === 4 && i % 2 === 0 ? -0.005 : 0), -0.012 + (c > 0 ? 0.074 : 0.082) * out * fold * c];
  }, true, (i, j) => uv(ORNAMENT.folds, 0.9 * i, 1 - j / 4));
}

/** A veil from the crown of the head down behind the shoulders: each row its height, how far it stands off, and half the angle it leaves open in front. */
function veil(pen: Pen, r: number, drop: number, spread: number): void {
  const columns = 9;
  const rows: readonly (readonly [y: number, out: number, open: number])[] = [[1.46 * r, 0, 40], [1.36 * r, 0.62, 40], [0.86 * r, 1.13, 44], [0.1 * r, 1.25, 52], [-0.85 * r, 1.2, 62], [-drop, spread, 84]];
  pen.skin(columns, rows.length - 1, (i, j) => {
    const { 0: y, 1: out, 2: open } = rows[j] ?? [0, 1, 40];
    const a = degrees(90 + open + ((360 - 2 * open) * i) / columns);
    const wave = i % 2 === 0 ? 1 : 1 - 0.018 * j;
    return [r * out * wave * Math.cos(a), y, r * 1.08 * out * wave * Math.sin(a) + (j < 3 ? 0.08 * r : 0)];
  }, false, (i, j) => uv(ORNAMENT.folds, i * 0.8, 1 - j / 6));
}

/** A limb or a sleeve through `path`, `r` its radii. */
const limb = (pen: Pen, own: Tone, path: readonly P3[], r: readonly number[], sides = 5): void => { pen.use(own).tube(path, r, sides); };
const ball = (pen: Pen, own: Tone, [x, y, z]: P3, rx: number, ry: number, sides = 5): void => {
  pen.with(new Matrix4().makeTranslation(x, y, z), () => { pen.use(own).lathe([[0, -ry], [0.93 * rx, -0.35 * ry], [0.85 * rx, 0.5 * ry], [0, ry]], sides, 90); });
};
const posed = (at: P3, tilt: number, turn: number, nod = 0): Matrix4 => new Matrix4().makeRotationZ(tilt).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(nod)).setPosition(new Vector3(...at));

/** A band of gold with a leaf over each of its sides. */
function crown(pen: Pen, r: number, y: number, gold: Tone): void {
  const n = 7;
  pen.use(gold).lathe([[r, y], [1.05 * r, y + 0.32 * r]], n, 80);
  for (let k = 0; k < n; k += 1) {
    const [a, w] = [(2 * Math.PI * (k + 0.5)) / n, 0.3 * r];
    const at = (o: number, up: number): P3 => [1.05 * r * Math.cos(a) - o * Math.sin(a), y + up * r, 1.05 * r * Math.sin(a) + o * Math.cos(a)];
    pen.face([at(w, 0.3), at(-w, 0.3), at(0, 0.95)]);
    pen.face([at(-w, 0.3), at(w, 0.3), at(0, 0.95)]);
  }
}

/** The columns of a body from its back round her right side and front to her left, and which are folds, which hollows between them. */
const TURNS = [270, 205, 168, 147, 127, 108, 90, 72, 53, 33, 12, -25, -90];
const PIPES = [0, 0.3, 1, -1, 1, -1, 1, -1, 1, -1, 1, 0.3, 0];
const STAND: readonly Row[] = [
  [0.02, 0, 0, 0.15, 0.115, 0.1], [0.06, 0, 0, 0.144, 0.108, 0.097], [0.18, 0.003, 0.002, 0.125, 0.095, 0.087], [0.34, 0.014, 0.004, 0.125, 0.09, 0.084], [0.5, 0.03, 0.005, 0.132, 0.088, 0.082],
  [0.62, 0.029, 0.002, 0.123, 0.079, 0.075], [0.72, 0.012, 0, 0.112, 0.071, 0.069], [0.785, 0.001, 0, 0.114, 0.066, 0.066], [0.832, -0.004, -0.003, 0.088, 0.05, 0.053], [0.885, -0.002, 0, 0.033, 0.035, 0.035],
];
/** The body's middle and half widths at a height between its rows. */
function rowAt(rows: readonly Row[], y: number): Row {
  const k = Math.max(0, Math.min(rows.length - 2, rows.findIndex((_, i) => y <= (rows[i + 1]?.[0] ?? Infinity))));
  const [a, b] = [rows[k] ?? [0, 0, 0, 0, 0, 0], rows[k + 1] ?? [1, 0, 0, 0, 0, 0]];
  const t = (y - a[0]) / (b[0] - a[0]);
  const mix = (n: 1 | 2 | 3 | 4 | 5): number => a[n] + (b[n] - a[n]) * t;
  return [y, mix(1), mix(2), mix(3), mix(4), mix(5)];
}

function standing(pen: Pen, paint: Paint): void {
  pen.use(paint.lining).lathe([[0.158, 0], [0.158, 0.02], [0, 0.02]], 8, 30);
  pen.use(paint.gown);
  body(pen, STAND, TURNS, (y, _, i) => (PIPES[i] ?? 0) * 0.014 * Math.max(0, 1 - y / 0.5), (a, y) => uv(ORNAMENT.folds, a / 24, y / 0.885));
  // The mantle drawn across from her right hip and gathered under the Child: its hem climbs from her right ankle to her left knee.
  pen.use(paint.mantle);
  const wide = 8;
  pen.skin(wide, 4, (i, j) => {
    const hem = 0.15 + 0.24 * (i / wide) ** 1.3;
    const y = hem + (0.665 - hem) * (Math.max(0, j - 1) / 3);
    const { 1: cx, 2: cz, 3: rx, 4: front, 5: back } = rowAt(STAND, y);
    const a = degrees(200 - (196 * i) / wide);
    const out = j === 0 ? 0.013 : 0.014 + (j === 1 && i % 2 === 0 ? 0.007 : 0) - (j === 4 ? 0.007 : 0);
    return [cx + (rx + out) * Math.cos(a), y, cz + ((Math.sin(a) > 0 ? front : back) + out) * Math.sin(a)];
  }, false, (i, j) => uv(ORNAMENT.swags, (2 * i) / wide - 1, Math.max(0, j - 1) / 3));
  // Its end falls in zigzags from under her left arm.
  pen.use(paint.lining);
  const zig = [[0.088, 0.1], [0.118, 0.09], [0.127, 0.066], [0.15, 0.058], [0.15, 0.03]] as const;
  pen.skin(4, 2, (i, j) => {
    const [x, z] = zig[i] ?? [0, 0];
    const foot = [0.5, 0.42, 0.41, 0.33, 0.33][i] ?? 0.4;
    return [x + 0.024 - 0.008 * j, foot + (0.665 - foot) * (j / 2), z + (i % 2 === 0 ? 0.008 : -0.002)];
  }, false, (i, j) => uv(ORNAMENT.folds, 0.6 * i, j / 2));
  // Her arms: the right holds a flower up, the left the Child.
  limb(pen, paint.mantle, [[-0.092, 0.795, 0], [-0.124, 0.7, 0.03], [-0.088, 0.688, 0.108]], [0.034, 0.043, 0.02]);
  limb(pen, paint.mantle, [[0.092, 0.795, 0], [0.132, 0.69, 0.024], [0.09, 0.65, 0.102]], [0.034, 0.045, 0.024]);
  ball(pen, paint.skin, [-0.079, 0.7, 0.117], 0.015, 0.02);
  ball(pen, paint.skin, [0.076, 0.652, 0.108], 0.017, 0.016);
  limb(pen, paint.gold, [[-0.082, 0.665, 0.124], [-0.088, 0.815, 0.12]], [0.005, 0.009], 4);
  // The Child, turned to her, a hand on her breast.
  pen.with(posed([0.092, 0.71, 0.07], -0.16, -0.5), () => {
    pen.use(paint.lining).lathe([[0.02, -0.07], [0.042, -0.035], [0.034, 0.03], [0.012, 0.064]], 7, 80);
    limb(pen, paint.lining, [[-0.012, -0.045, 0.02], [-0.016, -0.05, 0.05], [-0.018, -0.1, 0.054]], [0.024, 0.02, 0.012]);
    limb(pen, paint.skin, [[-0.026, 0.035, 0.012], [-0.07, 0.03, 0.036]], [0.013, 0.007], 4);
    pen.with(posed([0, 0.09, 0.004], 0, -0.3), () => { pen.use(paint.skin); face(pen, 0.026, 6); });
    ball(pen, paint.hair, [0, 0.096, -0.006], 0.031, 0.034, 6);
  });
  // Her head, bent a little toward him under a crowned veil.
  pen.with(posed([0.002, 0.919, 0.006], -0.1, 0.16), () => {
    pen.use(paint.skin);
    face(pen, 0.0375);
    pen.use(paint.hair).skin(1, 2, (i, j) => [-0.038 + 0.014 * i, 0.036 - 0.052 * j, 0.004 + 0.028 * i - 0.004 * j], true);
    pen.skin(1, 2, (i, j) => [0.038 - 0.014 * i, 0.036 - 0.052 * j, 0.004 + 0.028 * i - 0.004 * j]);
    pen.use(paint.veil);
    veil(pen, 0.0385, 0.1, 1.9);
    crown(pen, 0.043, 0.026, paint.gold);
  });
}

const SIT: readonly Row[] = [
  [0.036, 0, -0.01, 0.366, 0.258, 0.236], [0.07, 0, -0.01, 0.37, 0.26, 0.234], [0.14, 0, -0.012, 0.345, 0.246, 0.23], [0.26, 0, -0.012, 0.315, 0.238, 0.222], [0.37, 0, -0.016, 0.288, 0.236, 0.21], [0.43, 0, -0.026, 0.262, 0.226, 0.2],
  [0.468, 0, -0.045, 0.226, 0.176, 0.18], [0.5, 0, -0.066, 0.18, 0.112, 0.15], [0.57, 0.002, -0.078, 0.14, 0.084, 0.115], [0.67, 0.003, -0.08, 0.15, 0.092, 0.104], [0.72, 0.003, -0.079, 0.16, 0.084, 0.096], [0.754, 0.002, -0.076, 0.148, 0.078, 0.084],
];
/** Her bare neck and shoulders over the neckline (#72). */
const NECK: readonly Row[] = [[0.736, 0.002, -0.074, 0.143, 0.066, 0.078], [0.765, -0.002, -0.068, 0.092, 0.052, 0.058], [0.788, -0.006, -0.056, 0.046, 0.042, 0.044], [0.85, -0.012, -0.04, 0.038, 0.036, 0.04]];
const SEAT = [270, 230, 200, 178, 162, 150, 138, 126, 114, 102, 90, 78, 66, 54, 42, 30, 18, 2, -20, -50, -90];

/** A hand, its wrist at the origin, palm down, its fingers along +Z; the thumb on the side `s`. */
function hand(pen: Pen, own: Tone, at: Matrix4, s: number): void {
  pen.with(at, () => {
    pen.use(own).skin(6, 2, (i, j) => {
      const a = (Math.PI * i) / 3;
      const [rx, ry, z] = ([[0.012, 0.01, -0.006], [0.0175, 0.009, 0.014], [0.0155, 0.007, 0.031]] as const)[j] ?? [0, 0, 0];
      return [rx * Math.cos(a), ry * Math.sin(a), z];
    });
    [0.027, 0.032, 0.03, 0.023].forEach((long, k) => {
      const x = s * (0.0115 - 0.0077 * k);
      pen.tube([[x, 0, 0.028], [1.12 * x, -0.001, 0.028 + 0.55 * long], [1.2 * x, -0.01, 0.028 + long]], [0.0046, 0.0043, 0.0024], 3);
    });
    pen.tube([[s * 0.012, 0, 0.005], [s * 0.024, -0.003, 0.02], [s * 0.023, -0.008, 0.034]], [0.0055, 0.0048, 0.0026], 3);
  });
}

/** The seated Virgin, her knees apart under a mantle that hangs between them in loops and spreads over the ground. */
function seated(pen: Pen, paint: Paint): void {
  const bump = (a: number, at: number, wide: number): number => Math.exp(-(((a - at) / wide) ** 2));
  const rise = (y: number, from: number, to: number): number => Math.max(0, Math.min(1, (y - from) / (to - from)));
  const shape = (y: number, a: number, i: number): number => {
    const knees = 0.05 * rise(y, 0.05, 0.34) * (1 - rise(y, 0.43, 0.5)) * (bump(a, 56, 17) + bump(a, 124, 17));
    const between = -0.045 * rise(y, 0.03, 0.16) * (1 - rise(y, 0.42, 0.49)) * bump(a, 90, 15);
    const hem = 0.02 * Math.max(0, 1 - y / 0.16) * (i % 2 === 0 ? 1 : -1) * (a > 0 && a < 200 ? 1 : 0.4);
    return knees + between + hem;
  };
  // Below the lap the mantle, its front hung in loops; over it the gown, gathered at the waist.
  const [low, high] = [SIT.slice(0, 8), SIT.slice(7)];
  // The rock under it all, rough at its edge.
  pen.use(tone('#6e5a42')).skin(22, 2, (i, j) => {
    const a = (2 * Math.PI * i) / 22;
    const r = (j === 0 ? 1.0 : 0.985) + 0.022 * Math.sin(7 * a + 2 * j) + 0.016 * Math.sin(11 * a + 1);
    return j === 2 ? [0, 0.036, 0] : [0.383 * r * Math.cos(a), j === 0 ? 0 : 0.034 - 0.008 * Math.sin(5 * a), -0.005 + 0.255 * r * Math.sin(a)];
  }, true);
  pen.use(paint.mantle);
  body(pen, low, SEAT.slice(5, 16), (y, a, i) => shape(y, a, i + 5), (a, y) => uv(ORNAMENT.swags, (90 - a) / 62, 0.94 * (y / 0.5)));
  body(pen, low, SEAT.slice(15), (y, a, i) => shape(y, a, i + 15), (a, y) => uv(ORNAMENT.folds, a / 19, y / 0.6));
  pen.use(paint.lining);
  body(pen, low, SEAT.slice(0, 6), (y, a, i) => shape(y, a, i), (a, y) => uv(ORNAMENT.folds, a / 23, y / 0.6));
  pen.use(paint.gown);
  const round = SEAT.filter((_, i) => i % 2 === 0);
  body(pen, high, round, () => 0, (a, y) => uv(ORNAMENT.folds, a / 15, y / 1.1));
  // Bare shoulders, and a neck in the shade of the chin.
  const shaded: Tone = { ...paint.skin, rgb: [0.5 * paint.skin.rgb[0], 0.45 * paint.skin.rgb[1], 0.42 * paint.skin.rgb[2]] };
  body(pen, NECK, round, () => 0, (_, y) => {
    pen.use(y > 0.8 ? shaded : paint.skin);
    return [0, 0];
  });
  // The block she sits on shows at her left.
  pen.use(tone('#7b6345')).box(0.22, 0, -0.2, 0.372, 0.355, 0.13, 'yY');
  pen.board([[0.372, 0.355], [0.355, 0.382], [0.22, 0.39], [0.22, 0.355]], -0.2, 0.13);
  // The book and the Child who reads it.
  pen.with(posed([-0.062, 0.508, 0.092], 0.1, 0.22, 0.5), () => {
    pen.use(paint.veil).box(-0.076, 0, -0.045, 0.076, 0.02, 0.05, 'y');
    pen.use(paint.lining).box(-0.082, -0.012, -0.052, 0.082, 0, 0.056);
  });
  pen.with(posed([0.092, 0.578, 0.05], 0.28, -0.5).multiply(new Matrix4().makeScale(1.13, 1.13, 1.13)), () => {
    const trunk = [[0.045, -0.1], [0.066, -0.07], [0.064, -0.02], [0.054, 0.035], [0.043, 0.068], [0.018, 0.09]] as const;
    pen.use(paint.gown).skin(10, 5, (i, j) => {
      const { 0: r, 1: y } = trunk[j] ?? [0, 0];
      const a = (2 * Math.PI * i) / 10;
      return [r * Math.cos(a), y, 0.88 * r * Math.sin(a)];
    }, true, (i, j) => uv(ORNAMENT.folds, 0.9 * i, j / 5));
    limb(pen, paint.gown, [[-0.028, -0.07, 0.03], [-0.05, -0.05, 0.095], [-0.055, -0.064, 0.15], [-0.056, -0.047, 0.172]], [0.038, 0.032, 0.018, 0.011], 6);
    limb(pen, paint.gown, [[0.03, -0.075, 0.03], [0.026, -0.06, 0.1], [0.024, -0.08, 0.152], [0.024, -0.064, 0.175]], [0.038, 0.032, 0.018, 0.011], 6);
    limb(pen, paint.gown, [[-0.036, 0.052, 0.014], [-0.076, 0.004, 0.05], [-0.13, -0.004, 0.06]], [0.024, 0.022, 0.013]);
    ball(pen, paint.skin, [-0.142, -0.004, 0.062], 0.014, 0.013);
    // He looks up to her, his head thrown back.
    pen.with(posed([-0.004, 0.13, 0.008], 0.3, -0.85, -0.3), () => {
      pen.use(paint.skin);
      face(pen, 0.044, 10);
      const tuft = (i: number, j: number): number => Math.sin(2.6 * (i % 11) + 2.2 * j);
      pen.skin(11, 6, (i, j) => {
        const a = (2 * Math.PI * i) / 11, b = -1.25 + 0.47 * j;
        const curl = 1 + 0.06 * tuft(i, j);
        return [0.049 * curl * Math.cos(b) * Math.cos(a), 0.01 + 0.054 * curl * Math.sin(b), -0.016 - 0.048 * curl * Math.cos(b) * Math.sin(a)];
      }, false, (i, j) => {
        pen.use(tuft(i, j) > 0 ? CURLS : paint.gold);
        return [0, 0];
      });
    });
  });
  limb(pen, paint.gown, [[-0.112, 0.738, -0.076], [-0.158, 0.7, -0.068], [-0.18, 0.632, -0.045], [-0.186, 0.572, -0.008], [-0.16, 0.53, 0.052], [-0.108, 0.524, 0.106]], [0.03, 0.052, 0.053, 0.055, 0.045, 0.023], 7);
  limb(pen, paint.mantle, [[0.114, 0.738, -0.076], [0.162, 0.7, -0.068], [0.184, 0.632, -0.045], [0.188, 0.572, -0.008], [0.164, 0.53, 0.05], [0.104, 0.535, 0.108]], [0.03, 0.052, 0.055, 0.056, 0.044, 0.023], 7);
  hand(pen, paint.skin, posed([-0.108, 0.533, 0.107], 0.15, 0.72, 0.12), 1);
  hand(pen, paint.skin, posed([0.106, 0.542, 0.108], 0.55, -0.95, -0.05), -1);
  // Her head leans toward him and bows over the page, her hair loose under a kerchief.
  pen.with(posed([-0.014, 0.872, -0.016], 0.11, 0.2, 0.26), () => {
    pen.use(paint.skin);
    features(pen, 0.0545);
    tresses(pen, paint.hair, paint.gold);
    pen.use(paint.veil);
    kerchief(pen);
  });
}

export const bareVirgin = (): BufferGeometry => drawn('virgin-bare', (pen) => { standing(pen, BARE); });
export const paintedVirgin = (): BufferGeometry => drawn('virgin-painted', (pen) => { standing(pen, PAINTED); });
export const seatedVirgin = (): BufferGeometry => drawn('virgin-seated', (pen) => { seated(pen, WERVE); });
/** The width and depth of the forms for a height of one, by which a record's are met. */
export const VIRGIN = { standing: { w: 0.32, d: 0.22 }, seated: { w: 0.77, d: 0.5 } } as const;
