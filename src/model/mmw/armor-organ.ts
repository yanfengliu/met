/**
 * The pipe organ on the Arms and Armor Court's north balcony (Met object 503670, Thomas Appleton, 1830; its record gives 4.902 m of height, 2.819 of width
 * and 2.743 of depth). Its front is read on docs/research/interior-images.md #105 and #P7, the first of which looks at it square on: three towers of three and five
 * gilt pipes under flared caps, the middle one on a corbel, two flats of six between them under carved scrolls, and below the impost a panelled case round
 * the keys. Its body is the record's own block (../galleries/display.ts), just inside this case.
 */
import { Matrix4 } from 'three';

import { BALCONY_FLOOR, AXIS_Z } from './armor-dims.js';
import { section, tone } from './armor-mesh.js';
import type { P2, P3, Pen } from './armor-mesh.js';

/** The case's mahogany is golden brown in #78, its caps, impost and rails redder and darker. */
const MAHOGANY = tone('#784820', 0.42);
const TRIM = tone('#5a2a14', 0.36);
const CARVED = tone('#30180f', 0.42);
const SHADE = tone('#0f0907', 0.9);
const PIPE = tone('#f2cd76', 0.33, 0.8);
const LIP = tone('#6d5122', 0.5, 0.6);
const IVORY = tone('#e2d8c0', 0.4);

const W = 1.475;
/** The step it stands on: #105 shows its caps 5.2 m over the balcony. */
const STEP = 0.3;
/** From the balcony's floor: the impost, the flats' head, and the towers' caps. */
const IMPOST = 1.72;
const HEAD = 3.76;
const SIDE = { cap: 4.13, top: 4.49 } as const;
const MIDDLE = { foot: 2.3, cap: 4.46, top: 4.9 } as const;

const impost = section([[0, 0], [0.03, 0.015], [0.045, 0.045], [0.09, 0.07], [0.09, 0.1], [0, 0.1]]);
const base = section([[0, 0], [0.05, 0], [0.05, 0.12], [0.02, 0.16], [0, 0.16]]);
const cap = (h: number): ReturnType<typeof section> => section([[0, 0], [0.035, 0.03], [0.02, 0.09], [0.035, 0.3 * h], [0.1, 0.55 * h], [0.115, 0.6 * h], [0.115, h], [0, h]]);
const rail = section([[0, 0], [0.03, 0.02], [0.03, 0.09], [0, 0.11]]);

/** One pipe's front half: its foot, its mouth and its body. */
function pipe(pen: Pen, x: number, z: number, r: number, foot: number, mouth: number, top: number): void {
  const at = (i: number, y: number, radius: number): P3 => {
    const a = ((i - 2) * Math.PI) / 3.6;
    return [x + radius * Math.sin(a), y, z + radius * Math.cos(a)];
  };
  pen.use(PIPE).skin(4, 1, (i, j) => at(i, j === 0 ? foot : mouth, j === 0 ? 0.3 * r : r));
  pen.skin(4, 1, (i, j) => at(i, j === 0 ? mouth : top, r));
  const out = z + r + 0.001;
  pen.use(SHADE).face([[x - 0.55 * r, mouth + 0.02, out], [x + 0.55 * r, mouth + 0.02, out], [x + 0.55 * r, mouth + 0.32 * r + 0.02, out], [x - 0.55 * r, mouth + 0.32 * r + 0.02, out]]);
  pen.use(LIP).face([[x - 0.55 * r, mouth + 0.32 * r + 0.02, out], [x + 0.55 * r, mouth + 0.32 * r + 0.02, out], [x, mouth + 2.3 * r, out]]);
}

/** A tower's plan: half a hexagon standing `out` before the case. */
const bay = (x: number, half: number, out: number): P2[] => [[x - half, 0.02], [x - half, 0.1], [x - 0.5 * half, 0.1 + out], [x + 0.5 * half, 0.1 + out], [x + half, 0.1], [x + half, 0.02]];
function lid(pen: Pen, plan: readonly P2[], y: number, up: boolean): void {
  const corners = plan.map(([x, z]): P3 => [x, y, z]);
  pen.face(up ? corners : corners.reverse());
}

/** The panel of a door or a pilaster: a frame of wood round a sunk field. */
function panel(pen: Pen, x0: number, y0: number, x1: number, y1: number, z: number): void {
  const w = 0.055;
  pen.box(x0, y0, z, x1, y0 + w, z + 0.018, 'z');
  pen.box(x0, y1 - w, z, x1, y1, z + 0.018, 'z');
  pen.box(x0, y0 + w, z, x0 + w, y1 - w, z + 0.018, 'zyY');
  pen.box(x1 - w, y0 + w, z, x1, y1 - w, z + 0.018, 'zyY');
}

const scroll: readonly P2[] = [
  [0.3, HEAD + 0.15], [1.03, HEAD + 0.15], [1.03, HEAD + 0.3], [0.93, HEAD + 0.27], [0.8, HEAD + 0.27], [0.66, HEAD + 0.32], [0.55, HEAD + 0.41], [0.48, HEAD + 0.55],
  [0.47, HEAD + 0.64], [0.5, HEAD + 0.69], [0.49, HEAD + 0.75], [0.43, HEAD + 0.78], [0.37, HEAD + 0.74], [0.3, HEAD + 0.7],
];

/** The organ in the mesh's own frame, its front along +Z on z = 0, its foot on y = 0, on its step. */
export function organ(pen: Pen): void {
  pen.use(MAHOGANY);
  const [front, back] = [0.1, -2.87];
  pen.box(-W - 0.06, -STEP, back, W + 0.06, 0, front + 0.06, 'yz');
  pen.box(-W, 0, back, W, IMPOST, -0.05, 'yz');
  pen.box(-W + 0.03, IMPOST, back, W - 0.03, HEAD, -0.05, 'yz');
  for (const s of [-1, 1]) {
    pen.box(Math.min(s * W, s * 0.52), 0, -0.05, Math.max(s * W, s * 0.52), IMPOST, front, 'z');
    panel(pen, Math.min(s * 1.4, s * 0.98), 0.24, Math.max(s * 1.4, s * 0.98), 1.6, front);
    panel(pen, Math.min(s * 0.92, s * 0.56), 0.24, Math.max(s * 0.92, s * 0.56), 1.6, front);
  }
  pen.box(-0.52, 1.5, -0.05, 0.52, IMPOST, front, 'zxX');
  pen.box(-0.52, 0.6, -0.05, 0.52, 0.72, 0.42, 'z');
  pen.use(TRIM).run([[-W, back], [-W, front], [W, front], [W, back]], 0, base);
  pen.run([[-W, back], [-W, front], [W, front], [W, back]], IMPOST, impost);
  pen.use(SHADE).face([[-0.52, 0, -0.045], [0.52, 0, -0.045], [0.52, 1.5, -0.045], [-0.52, 1.5, -0.045]]);
  pen.use(IVORY);
  for (let k = 0; k < 3; k += 1) pen.box(-0.42, 0.74 + 0.075 * k, -0.04, 0.42, 0.765 + 0.075 * k, 0.3 - 0.11 * k, 'z');
  // Above the impost: the dark behind the pipes, the posts between the fields, the flats' heads.
  pen.use(SHADE).face([[-W + 0.04, IMPOST + 0.1, -0.04], [W - 0.04, IMPOST + 0.1, -0.04], [W - 0.04, SIDE.cap, -0.04], [-W + 0.04, SIDE.cap, -0.04]]);
  for (const s of [-1, 1]) {
    pen.use(MAHOGANY);
    const post = (a: number, b: number, top: number, z = front): void => { pen.box(Math.min(s * a, s * b), IMPOST + 0.1, -0.05, Math.max(s * a, s * b), top, z, 'zy'); };
    post(W, W - 0.05, SIDE.cap);
    post(1.06, 0.96, SIDE.cap);
    post(0.4, 0.28, MIDDLE.cap);
    pen.box(Math.min(s * 0.96, s * 0.4), HEAD - 0.06, -0.05, Math.max(s * 0.96, s * 0.4), HEAD + 0.15, front - 0.02, 'zxX');
    pen.box(Math.min(s * 0.96, s * 0.4), IMPOST + 0.1, -0.05, Math.max(s * 0.96, s * 0.4), 2.14, front - 0.02, 'zxX');
    panel(pen, Math.min(s * 0.92, s * 0.44), 1.88, Math.max(s * 0.92, s * 0.44), 2.1, front - 0.02);
    pen.use(CARVED).board(s > 0 ? scroll : scroll.map(([x, y]): P2 => [-x, y]).reverse(), -0.05, 0.03);
    // Carved leaves over the pipes of the flat.
    pen.board([[-0.27, 0], [-0.24, -0.07], [-0.13, -0.045], [0, -0.13], [0.13, -0.045], [0.24, -0.07], [0.27, 0]].map(([x = 0, y = 0]): P2 => [s * 0.68 + x, HEAD - 0.06 + y]), 0.05, 0.07, 'f');
    pen.use(MAHOGANY);
    for (let k = 0; k < 6; k += 1) pipe(pen, s * 0.68 + 0.0925 * (k - 2.5), 0.02, 0.042, 2.14, 2.5 + 0.035 * Math.abs(k - 2.5), HEAD);
    // The side tower.
    const plan = bay(s * 1.26, 0.2, 0.1);
    pen.use(TRIM).run(plan, SIDE.cap, cap(SIDE.top - SIDE.cap));
    lid(pen, plan, SIDE.cap, false);
    lid(pen, plan, SIDE.top, true);
    pen.run(plan, IMPOST + 0.1, rail);
    lid(pen, plan, IMPOST + 0.21, true);
    for (const k of [-1, 0, 1]) pipe(pen, s * 1.26 + 0.112 * k, k === 0 ? 0.125 : 0.07, 0.054, IMPOST + 0.21, k === 0 ? 2.42 : 2.52, SIDE.cap);
  }
  const plan = bay(0, 0.28, 0.17);
  pen.use(TRIM).run(plan, MIDDLE.cap, cap(MIDDLE.top - MIDDLE.cap));
  lid(pen, plan, MIDDLE.cap, false);
  lid(pen, plan, MIDDLE.top, true);
  pen.box(-0.4, SIDE.cap, -0.4, 0.4, MIDDLE.cap + 0.2, -0.05, 'y');
  pen.run(plan, MIDDLE.foot - 0.11, rail);
  lid(pen, plan, MIDDLE.foot, true);
  for (const k of [-2, -1, 0, 1, 2]) pipe(pen, 0.112 * k, 0.215 - 0.045 * k * k, 0.056, MIDDLE.foot, 2.64 + 0.06 * Math.abs(k), MIDDLE.cap);
  // The corbel under the middle tower.
  pen.at(new Matrix4().makeTranslation(0, 0, 0.09)).use(CARVED).lathe([[0, 1.86], [0.035, 1.87], [0.05, 1.92], [0.03, 1.95], [0.11, 2.02], [0.17, 2.1], [0.2, 2.16], [0.24, MIDDLE.foot - 0.11]], 10, 60, -Math.PI, Math.PI);
}

/** Its place: before the balcony's middle, facing the court. */
export const ORGAN_AT: Matrix4 = new Matrix4().makeRotationY(-Math.PI / 2).setPosition(94.33, BALCONY_FLOOR + STEP, AXIS_Z + 0.15);
