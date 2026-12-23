/**
 * The bronze cannon before the parade (docs/research/interior-images.md #P7 and #104: it stood there in 2025), a long gun of green bronze on two iron trestles, its muzzle
 * toward the south door, inside a line taped on the floor, a card on a post at each side. The record it belongs to is not known; its measures are read on
 * #P7 through a camera solved on the doors, to about 0.05 m.
 */
import { Matrix4 } from 'three';

import { card, WORN } from './armor-arms.js';
import { FLOOR } from './armor-dims.js';
import { tone } from './armor-mesh.js';
import type { P3, Pen, Tone } from './armor-mesh.js';

/** The bronze from bare and dark to pale with verdigris: #P7 shows it at 0.3 of the wall's light, blotched, browner on top where hands have passed. */
const PATINA: readonly Tone[] = [
  tone('#30322d', 0.5, 0.35), tone('#41433c', 0.55, 0.3), tone('#4b534d', 0.6, 0.2), tone('#55625a', 0.65, 0.12), tone('#627168', 0.7, 0.1), tone('#79887f', 0.75, 0.05), tone('#8f9b92', 0.8, 0),
];
const BORE = tone('#171916', 0.8);
const TRESTLE = tone('#4b4d52', 0.55);
const TAPE = tone('#262526', 0.8);

/** The barrel's axis: from the muzzle's face to the breech, world X, Z and the height over the floor. */
export const CANNON = { muzzle: 64.4, breech: 67.5, z: -79.3, y: 0.56 } as const;

/** Radius against distance from the muzzle, and how deep the casting's relief is there. */
type Station = readonly [s: number, r: number, relief?: number];
const BARREL: readonly Station[] = [
  [0, 0.128], [0.004, 0.15], [0.02, 0.166], [0.045, 0.168], [0.075, 0.16], [0.1, 0.143], [0.13, 0.133], [0.16, 0.131], [0.17, 0.144], [0.19, 0.146], [0.2, 0.134],
  [0.23, 0.134, 4], [0.27, 0.135, 5], [0.31, 0.135, 5], [0.35, 0.136, 4], [0.37, 0.136], [0.38, 0.149], [0.4, 0.151], [0.42, 0.138],
  [0.55, 0.14], [0.68, 0.142, 2], [0.8, 0.144], [0.92, 0.146, 3], [1.02, 0.148, 3], [1.14, 0.15], [1.26, 0.152],
  [1.33, 0.154], [1.345, 0.172], [1.375, 0.181], [1.41, 0.182], [1.44, 0.174], [1.455, 0.16],
  [1.6, 0.162], [1.75, 0.164], [1.9, 0.166], [2.05, 0.168, 2], [2.2, 0.17, 4], [2.32, 0.172, 4], [2.44, 0.174, 3], [2.58, 0.177], [2.72, 0.179],
  [2.86, 0.181], [2.88, 0.196], [2.92, 0.204], [2.97, 0.204], [3.0, 0.196], [3.03, 0.17], [3.06, 0.11], [3.1, 0],
];

/** A number from 0 to 1 for a pair of whole numbers. */
function scatter(a: number, b: number): number {
  const mixed = Math.imul(Math.imul(a + 1, 0x27d4eb2d) ^ Math.imul(b + 1, 0x165667b1), 0x2c1b3c6d);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
}
/** Even noise over the barrel, its blots `size` metres: s along it in metres, and the turn about it as a point on a circle, so that it closes. */
function blotch(s: number, turn: number, size: number): number {
  const round = Math.round(1.05 / size);
  const x = s / size, y = turn * round;
  const i = Math.floor(x), j = Math.floor(y);
  const p = x - i, q = y - j;
  const u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q);
  const near = j % round, far = (j + 1) % round;
  return (scatter(i, near) * (1 - u) + scatter(i + 1, near) * u) * (1 - v) + (scatter(i, far) * (1 - u) + scatter(i + 1, far) * u) * v;
}

const ROUND = 24;
/** The barrel about the local Y axis, its muzzle at the origin. */
function barrel(pen: Pen): void {
  const last = BARREL.length - 1;
  const raised = (i: number, s: number, relief: number): number => (relief === 0 ? 0 : 0.001 * relief * (scatter(i % ROUND, Math.round(40 * s)) - 0.4));
  pen.skin(ROUND, last, (i, j): P3 => {
    const { 0: s, 1: r, 2: relief = 0 } = BARREL[j] ?? [0, 0];
    const a = (2 * Math.PI * i) / ROUND;
    const out = r + raised(i, s, relief);
    return [out * Math.cos(a), s, -out * Math.sin(a)];
  }, false, (i, j) => {
    const { 0: s, 2: relief = 0 } = BARREL[j] ?? [0, 0];
    const turn = (i % ROUND) / ROUND;
    // The top of the barrel lies along the local -X once it is laid down.
    const top = Math.max(0, -Math.cos(2 * Math.PI * turn));
    const worn = 0.62 * blotch(s, turn, 0.35) + 0.38 * blotch(s + 9, turn, 0.105);
    const cast = relief === 0 ? 0 : 0.35 * (scatter(i % ROUND, Math.round(40 * s)) - 0.5);
    const k = Math.round((0.12 + 0.95 * worn - (top === 0 ? 0 : 0.3 * top * blotch(s + 4, turn, 0.5)) + cast) * (PATINA.length - 1));
    pen.use(PATINA[Math.min(PATINA.length - 1, Math.max(0, k))] ?? BORE);
    return [0, 0];
  });
  // The muzzle's face and the bore.
  pen.use(PATINA[3] ?? BORE).lathe([[0.066, 0.004], [0.128, 0]], ROUND);
  pen.use(BORE).lathe([[0, 0.1], [0.062, 0.1], [0.066, 0.004]], 16);
}

export function cannon(pen: Pen): void {
  const { muzzle, breech, z, y } = CANNON;
  // The lathe's axis laid along +X.
  pen.at(new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(muzzle, FLOOR + y, z));
  barrel(pen);
  pen.at(null);
  const trunnion = muzzle + 1.85;
  pen.use(PATINA[1] ?? BORE).tube([[trunnion, FLOOR + y - 0.03, z - 0.27], [trunnion, FLOOR + y - 0.03, z + 0.27]], 0.062, 10);
  // The stubs of the lifting rings over the point of balance (#P7 shows them broken off).
  for (const side of [-0.07, 0.07]) {
    for (const x of [0.2, 0.42]) pen.tube([[trunnion + x, FLOOR + y + 0.14, z + side], [trunnion + x, FLOOR + y + 0.185, z + 1.1 * side]], [0.026, 0.02], 6);
  }
  pen.use(TRESTLE);
  for (const [x, top] of [[65.05, y - 0.13], [66.62, y - 0.15]] as const) {
    pen.box(x - 0.24, FLOOR, z - 0.33, x + 0.24, FLOOR + 0.035, z + 0.33, 'y');
    const [lo, hi] = [FLOOR + 0.035, FLOOR + top];
    const ring = (dx: number, dz: number, h: number): P3[] => [[x - dx, h, z + dz], [x + dx, h, z + dz], [x + dx, h, z - dz], [x - dx, h, z - dz]];
    const [foot, head] = [ring(0.12, 0.23, lo), ring(0.095, 0.155, hi)];
    foot.forEach((a, k) => {
      const [b, c, d] = [foot[(k + 1) % 4], head[(k + 1) % 4], head[k]];
      if (b !== undefined && c !== undefined && d !== undefined) pen.face([a, b, c, d]);
    });
    pen.face(head);
  }
  pen.use(TAPE);
  const [x0, z0, x1, z1] = [muzzle - 1.15, z - 0.98, breech + 0.62, z + 0.86];
  const line = (a: number, b: number, c: number, d: number): void => {
    const h = FLOOR + 0.0025;
    pen.face([[a, h, d], [c, h, d], [c, h, b], [a, h, b]]);
  };
  line(x0, z0, x1, z0 + 0.03);
  line(x0, z1 - 0.03, x1, z1);
  line(x0, z0 + 0.03, x0 + 0.03, z1 - 0.03);
  line(x1 - 0.03, z0 + 0.03, x1, z1 - 0.03);
  for (const [x, at, turn] of [[65.9, z0 + 0.14, Math.PI], [65.7, z1 - 0.14, 0], [muzzle - 0.4, z - 0.42, -Math.PI / 2]] as const) {
    pen.at(new Matrix4().makeRotationY(turn).setPosition(x, FLOOR, at)).use(WORN).lathe([[0.09, 0], [0.09, 0.008], [0, 0.012]], 12);
    card(pen, 0.22, 0.16, 0.42);
  }
  pen.at(null);
}
