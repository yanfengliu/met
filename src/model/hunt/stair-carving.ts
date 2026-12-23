/**
 * What is carved over the Grand Staircase's arches: Karl Bitter's trumpeting angels in the spandrels (LPC77), the scrolled console on each crown, the square
 * flowers along the archivolts, and the woman's mask on the great arch toward the hall. Read from P3 and interior-images.md #9 and #83 at native size, and
 * built from closed lumps, tubes and folded cloth that sink into the stone behind them. An arch's frame: x from its middle, y over the second floor and z out
 * of the wall.
 */
import * as THREE from 'three';

import { type MeshBuilder, type V2 } from '../lib/index.js';
import { arc } from './hall-build.js';
import { bracket, tube } from './hall-carving.js';
import { ARCADE } from './stair-dims.js';

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The outlines of a lump, as shares of its breadth and height: for the small ones, and for those the eye rests on. */
const SMALL = [[1, -0.03], [0.78, 0.66]] as const;
const ROUND = [[1, -0.03], [0.88, 0.5], [0.52, 0.87]] as const;

/** A rounded lump on the plane at `z`, `rx` by `ry` across and `out` proud. */
function lump(b: MeshBuilder, x: number, y: number, z: number, rx: number, ry: number, out: number, turn = 0, sides = 7, rings: readonly (readonly [number, number])[] = SMALL): void {
  const mark = b.vertexCount;
  const top = V(0, 0, out);
  b.grid(rings.map(([r, h]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return V(rx * r * Math.cos(a), ry * r * Math.sin(a), out * h);
  })).concat([Array.from({ length: sides }, () => top)]), { wrapU: true });
  b.transform(mark, new THREE.Matrix4().makeRotationZ(turn).setPosition(x, y, z));
}

/** A feather: a long thin leaf from its root, on the wall's face, bent over at its tip. */
function feather(b: MeshBuilder, x: number, y: number, z: number, angle: number, long: number, wide: number): void {
  const along = V(Math.cos(angle), Math.sin(angle), 0);
  const side = V(-Math.sin(angle), Math.cos(angle), 0);
  const p = (l: number, s: number, o: number): THREE.Vector3 => V(x, y, z + o).addScaledVector(along, l * long).addScaledVector(side, s * wide);
  const root = [p(0, 0.4, -0.03), p(0, 0, 0.03), p(0, -0.4, -0.03)];
  const tip = [p(1, 0.12, -0.03), p(1, 0, 0.004), p(1, -0.12, -0.03)];
  b.grid([root, [p(0.6, 0.5, -0.03), p(0.6, 0, 0.035), p(0.6, -0.5, -0.03)], tip]);
  b.polygon([...root].reverse());
  b.polygon(tip);
}

/**
 * A figure against the wall as one skin from the hem up, given level by level: its middle, height, half width, how far it stands out, and how deep the folds
 * of the cloth are there. Its back lies in the stone.
 */
function figure(b: MeshBuilder, line: readonly (readonly [x: number, y: number, half: number, out: number, fold: number])[]): void {
  const n = 10;
  const rows = line.map(([x, y, half, out, fold]) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (Math.PI * i) / n;
    const round = Math.sin(a) ** 0.8;
    // Every second line of the cloth lies back.
    return V(x - half * Math.cos(a), y, i === 0 || i === n ? -0.02 : out * round + (i % 2 === 0 ? -fold : fold));
  }));
  b.grid(rows);
  const wall = (row: readonly THREE.Vector3[]): THREE.Vector3[] => row.map((p) => p.clone().setZ(-0.02));
  const [foot, head] = [rows[0] ?? [], rows.at(-1) ?? []];
  b.grid([wall(foot), foot]);
  b.grid([head, wall(head)]);
}

/**
 * The angel right of an arch: upright on the impost, facing out, wings folded open behind, the head turned toward the console and a long trumpet lifted to it
 * with the near hand, the far hand raised by the shoulder. The cloth is drawn up to the shoulders here, its folds gathered at the waist.
 */
export function angel(b: MeshBuilder): void {
  const at = (x: number, y: number, z = 0): THREE.Vector3 => V(x, ARCADE.spring + y, z);
  // Wings: long feathers in two fans, shorter ones over their roots, and the wing's arm.
  for (const [k, long] of [0.62, 0.7, 0.74, 0.7, 0.56].entries()) feather(b, 1.74, ARCADE.spring + 1.42, 0.02, 0.98 - k * 0.5, long * 0.74, 0.12);
  for (const [k, long] of [0.4, 0.46, 0.44].entries()) feather(b, 1.7, ARCADE.spring + 1.4, 0.045, 0.7 - k * 0.55, long * 0.72, 0.13);
  for (const [k, long] of [0.5, 0.52, 0.42].entries()) feather(b, 1.38, ARCADE.spring + 1.4, 0.02, 2.0 + k * 0.4, long * 0.66, 0.11);
  tube(b, [at(1.6, 1.2, 0.03), at(1.78, 1.42, 0.05), at(1.93, 1.56, 0.04), at(2.0, 1.5, 0.01)], (t) => 0.045 * (1 - 0.6 * t), 4);

  // The body, leaning toward the arch: the skirt from its hem to the hips, the waist, the ribs, the shoulders and the foot of the neck.
  figure(b, ([
    [1.8, 0.02, 0.2, 0.1, 0.026], [1.765, 0.16, 0.176, 0.112, 0.024], [1.715, 0.44, 0.168, 0.128, 0.017], [1.685, 0.62, 0.17, 0.146, 0.011], [1.655, 0.78, 0.166, 0.138, 0.006], [1.632, 0.9, 0.146, 0.128, 0.002],
    [1.608, 0.99, 0.114, 0.11, 0.009], [1.588, 1.06, 0.128, 0.128, 0.008], [1.565, 1.17, 0.144, 0.14, 0.006], [1.546, 1.27, 0.15, 0.11, 0.004], [1.533, 1.325, 0.086, 0.078, 0], [1.525, 1.355, 0.046, 0.066, 0],
  ] as const).map(([x, y, half, out, fold]) => [x, ARCADE.spring + y, half, out, fold] as const));
  // The cloth's edge wound round the hips, one end flying out behind, and the feet.
  tube(b, [at(1.51, 0.82, 0.08), at(1.62, 0.9, 0.13), at(1.74, 0.93, 0.12), at(1.83, 0.84, 0.06), at(1.93, 0.62, 0.03), at(1.96, 0.42, 0.02)], (t) => 0.036 * (1 - 0.4 * t), 4);
  for (const [x, tip] of [[1.7, 1.67], [1.84, 1.86]] as const) tube(b, [at(x, 0.05, 0.06), at(x, 0.03, 0.12), at(tip, 0.0, 0.17)], () => 0.032, 4);

  // A band of cloth from the far shoulder across to the waist.
  tube(b, [at(1.66, 1.3, 0.03), at(1.63, 1.25, 0.115), at(1.56, 1.13, 0.142), at(1.5, 1.01, 0.095), at(1.49, 0.97, 0.03)], () => 0.02, 4);
  // The neck, the head turned, a crown of hair.
  tube(b, [at(1.53, 1.24, 0.04), at(1.523, 1.3, 0.06), at(1.49, 1.43, 0.09), at(1.475, 1.5, 0.09)], () => 0.044, 6);
  lump(b, 1.468, ARCADE.spring + 1.51, 0.045, 0.072, 0.098, 0.125, 0.16, 10, ROUND);
  lump(b, 1.492, ARCADE.spring + 1.553, 0.02, 0.1, 0.086, 0.108, 0.3, 10, ROUND);
  lump(b, 1.412, ARCADE.spring + 1.5, 0.095, 0.016, 0.022, 0.03, 0, 5);

  // The trumpet, and the hand under it; the other arm bent up by the wing.
  const bell = at(0.6, 1.93, 0.13);
  const mouth = at(1.41, 1.475, 0.13);
  tube(b, [mouth.clone(), mouth.clone().lerp(bell, 0.02), mouth.clone().lerp(bell, 0.8), mouth.clone().lerp(bell, 0.97), bell.clone()], (t) => (t < 0.7 ? 0.014 : t < 0.9 ? 0.024 : 0.062), 6);
  tube(b, [at(1.42, 1.3, 0.05), at(1.38, 1.27, 0.1), at(1.24, 1.24, 0.13), at(1.13, 1.33, 0.13), at(1.07, 1.6, 0.13), at(1.06, 1.66, 0.13)], (t) => 0.046 * (1 - 0.46 * t), 5);
  lump(b, 1.06, ARCADE.spring + 1.66, 0.1, 0.036, 0.045, 0.06, 0.4, 6);
  tube(b, [at(1.66, 1.3, 0.04), at(1.7, 1.29, 0.08), at(1.83, 1.13, 0.1), at(1.86, 1.12, 0.12), at(1.72, 1.33, 0.16), at(1.68, 1.39, 0.16)], (t) => 0.044 * (1 - 0.44 * t), 5);
}

/** Where the flat of the archivolt runs, out from the opening's edge, and the angles of its flowers from the crown. */
const FLOWERS = { r: ARCADE.half + 0.205, angles: [0.42, 0.72, 1.02, 1.32] } as const;

/** A flower's outline and its petals' ridges: for each of four petals the hollow before it and its two blunt corners, `reach` from the middle and `high` proud. */
const petals = (reach: number, hollow: number, high: number): THREE.Vector3[] => Array.from({ length: 12 }, (_, i) => {
  const [r, z, turn] = i % 3 === 0 ? [hollow, high < 0 ? high : high * 0.3, -Math.PI / 4] : [reach, high, i % 3 === 1 ? -0.4 : 0.4];
  const a = Math.PI / 4 + Math.floor(i / 3) * (Math.PI / 2) + turn;
  return V(r * Math.cos(a), r * Math.sin(a), z);
});

/** Square flowers along the archivolt, four either side of the console: four blunt petals round a button. */
export function flowers(b: MeshBuilder): void {
  for (const s of [-1, 1]) {
    for (const t of FLOWERS.angles) {
      const mark = b.vertexCount;
      b.grid([petals(0.112, 0.05, -0.004), petals(0.085, 0.036, 0.046), petals(0, 0, 0.018)], { wrapU: true });
      lump(b, 0, 0, 0, 0.034, 0.034, 0.062, 0, 6);
      b.transform(mark, new THREE.Matrix4().makeRotationZ(-s * t).setPosition(s * FLOWERS.r * Math.sin(t), ARCADE.spring + FLOWERS.r * Math.cos(t), 0.018));
    }
  }
}

/** The console on an arch's crown: a tall scrolled bracket that leans out to the architrave, coils on its cheeks, a leaf and a garland down its front, a cap. */
export function console(b: MeshBuilder): void {
  const [foot, head] = [ARCADE.spring + ARCADE.half - 0.16, 5.86];
  const h = head - foot;
  const width = 0.36;
  const side: V2[] = [
    [-0.02, 0], [0.05, 0], [0.12, 0.03 * h], [0.165, 0.09 * h], [0.17, 0.16 * h], [0.135, 0.23 * h], [0.115, 0.32 * h], [0.13, 0.43 * h], [0.18, 0.52 * h],
    ...arc(0.235, 0.755 * h, 0.155, 0.225 * h, -Math.PI / 2.6, Math.PI * 0.56, 8), [0.16, h], [-0.02, h],
  ];
  bracket(b, side, width, new THREE.Matrix4().makeTranslation(0, foot, 0));
  b.box([-0.225, head - 0.005, -0.02], [0.225, head + 0.05, 0.415], ['-z']);
  b.box([-0.25, head + 0.045, -0.02], [0.25, 6.07, 0.445], ['-z']);
  // The coils' eyes on both cheeks, and the coils themselves where the light catches them.
  for (const s of [-1, 1]) {
    for (const [out, up, r, n] of [[0.235, 0.755 * h, 0.1, 8], [0.095, 0.115 * h, 0.05, 4]] as const) {
      const mark = b.vertexCount;
      const coil = Array.from({ length: n }, (_, k) => {
        const a = (k / (n - 1)) * Math.PI * (n > 4 ? 2.5 : 1.2);
        const q = r * (1 - 0.68 * (k / (n - 1)));
        return V(q * Math.cos(a), q * Math.sin(a), 0.004);
      });
      tube(b, coil, (t) => 0.017 * (r / 0.1) * (1 - 0.3 * t), 3);
      lump(b, 0, 0, 0, r * 0.26, r * 0.26, 0.03, 0, 5);
      b.transform(mark, new THREE.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition((s * width) / 2, foot + up, out));
    }
  }
  // A leaf on the front of the coil, and flowers and fruit hanging from its foot.
  for (const [x, y, z, rx, ry, out] of [[0, 0.8, 0.33, 0.12, 0.17, 0.1], [-0.105, 0.72, 0.3, 0.06, 0.12, 0.08], [0.105, 0.72, 0.3, 0.06, 0.12, 0.08], [0, 0.5, 0.11, 0.1, 0.09, 0.11], [-0.075, 0.39, 0.09, 0.07, 0.075, 0.1], [0.075, 0.39, 0.09, 0.07, 0.075, 0.1], [0, 0.3, 0.08, 0.075, 0.08, 0.11], [0, 0.16, 0.11, 0.055, 0.07, 0.09]] as const) {
    lump(b, x, foot + y * h, z, rx, ry, out, 0, 7, ROUND);
  }
  // Scrolls that spread from the cap onto the wall.
  for (const s of [-1, 1]) {
    const line = Array.from({ length: 7 }, (_, k) => {
      const a = Math.PI / 2 + s * (-0.5 + (k / 6) * Math.PI * 1.7);
      const q = 0.115 * (1 - 0.62 * (k / 6));
      return V(s * 0.27 + q * Math.cos(a), foot + 0.72 * h + q * Math.sin(a), 0.045);
    });
    tube(b, line, (t) => 0.032 * (1 - 0.45 * t), 4);
  }
}

/** The mask of a woman in a headdress between two scrolls, on the crown of the great arch toward the hall; the origin is at her chin. */
export function mask(b: MeshBuilder): void {
  // Two broad scrolls and the plate they roll from.
  for (const s of [-1, 1]) {
    const line = Array.from({ length: 11 }, (_, k) => {
      const t = k / 10;
      const a = Math.PI / 2 + s * (0.35 - t * Math.PI * 2.3);
      const q = 0.155 * (1 - 0.74 * t);
      return V(s * 0.255 + q * Math.cos(a), 0.42 + q * Math.sin(a) * 1.25, 0.08 + 0.05 * t);
    });
    tube(b, line, (t) => 0.048 * (1 - 0.35 * t), 5);
    tube(b, [V(s * 0.3, 0.26, 0.05), V(s * 0.27, 0.16, 0.08), V(s * 0.18, 0.06, 0.09), V(s * 0.09, -0.02, 0.08), V(s * 0.05, -0.08, 0.05)], (t) => 0.05 * (1 - 0.4 * t), 5);
    // Hair falling beside the cheeks.
    tube(b, [V(s * 0.1, 0.5, 0.1), V(s * 0.16, 0.42, 0.12), V(s * 0.165, 0.28, 0.12), V(s * 0.14, 0.14, 0.12), V(s * 0.12, 0.06, 0.1)], (t) => 0.05 * (1 - 0.35 * t), 5);
    lump(b, s * 0.052, 0.315, 0.2, 0.027, 0.014, 0.03, 0, 6);
    lump(b, s * 0.052, 0.355, 0.2, 0.04, 0.014, 0.038, s * -0.12, 6);
    lump(b, s * 0.065, 0.225, 0.17, 0.05, 0.055, 0.055, 0, 7);
  }
  // Head, nose, mouth and chin; the headdress with its band and crest.
  lump(b, 0, 0.27, 0.06, 0.128, 0.195, 0.175, 0, 12, ROUND);
  lump(b, 0, 0.27, 0.2, 0.021, 0.062, 0.072, 0, 6);
  lump(b, 0, 0.17, 0.195, 0.042, 0.016, 0.04, 0, 6);
  lump(b, 0, 0.105, 0.17, 0.04, 0.032, 0.05, 0, 6);
  tube(b, [V(-0.16, 0.41, 0.1), V(-0.11, 0.455, 0.17), V(0, 0.475, 0.215), V(0.11, 0.455, 0.17), V(0.16, 0.41, 0.1)], () => 0.034, 5);
  for (const t of [-0.75, -0.38, 0, 0.38, 0.75]) {
    const mark = b.vertexCount;
    feather(b, 0, 0, 0.03, Math.PI / 2 - t, 0.37 - 0.1 * Math.abs(t), 0.11);
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0.47, 0.07));
  }
  lump(b, 0, 0.55, 0.12, 0.045, 0.055, 0.07, 0, 7);
}
