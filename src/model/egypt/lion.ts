/**
 * The Recumbent Lion (Met 549541, gallery 100), about 2575 to 2450 BC: speckled granite, 2 m long, lying on a plinth cut from the same block, its forelegs
 * straight out before it, the mane a cape that ends in a plain ruff round the face, the back falling from the crown to a low flat rump, the thigh a raised
 * plane with a firm front edge.
 * Read from The Met's view of its left side (docs/research/interior-images.md #133): heights to about 1 cm, lengths to 2; the widths and the side that
 * picture does not show are estimates from the gallery's own pictures.
 */
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { block, boxed, lying, round, skin, type Lying } from './loft.js';
import { PART } from './statuary.js';

export const LION = 549541;
export const LION_SIZE = { w: 0.73, h: 0.87, d: 2.01 } as const;

const PLINTH = 0.19;
/** Lengths `s` are from the plinth's front; +z is forward. */
const HALF = LION_SIZE.d / 2;
/** Every part goes on down into the plinth. */
const SUNK = PLINTH - 0.02;

type Line = readonly (readonly [number, number])[];
/** The value at `s` on a line through points, eased between them. */
function follow(line: Line, s: number): number {
  let [s0, v0] = line[0] ?? [0, 0];
  for (const [s1, v1] of line) {
    if (s <= s1) {
      const t = s1 > s0 ? Math.max(0, (s - s0) / (s1 - s0)) : 0;
      return v0 + (v1 - v0) * t;
    }
    [s0, v0] = [s1, v1];
  }
  return v0;
}
const ease = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The back from the crown to the rump, at the height where a ring's plane meets it, and the trunk's half width. */
const BACK: Line = [[0.44, 0.775], [0.47, 0.8], [0.52, 0.805], [0.58, 0.79], [0.68, 0.765], [0.8, 0.735], [0.93, 0.706], [1.1, 0.664], [1.18, 0.641], [1.3, 0.62], [1.4, 0.608], [1.6, 0.6], [1.74, 0.588], [1.83, 0.55], [1.9, 0.48], [1.945, 0.38], [1.965, 0.27]];
const WIDTH: Line = [[0.44, 0.17], [0.47, 0.205], [0.6, 0.215], [0.75, 0.225], [0.95, 0.228], [1.3, 0.222], [1.5, 0.232], [1.75, 0.25], [1.88, 0.235], [1.94, 0.2], [1.965, 0.15]];
/** Where the rings of the trunk stand: close at the ruff, at the shoulder and at the thigh's edge. */
const RINGS = [0.44, 0.443, 0.478, 0.482, 0.495, 0.51, 0.56, 0.62, 0.66, 0.68, 0.7, 0.74, 0.8, 0.85, 0.88, 0.92, 1, 1.1, 1.2, 1.29, 1.35, 1.39, 1.42, 1.445, 1.47, 1.51, 1.56, 1.62, 1.68, 1.74, 1.79, 1.83, 1.865, 1.895, 1.92, 1.945, 1.965];

function trunk(b: MeshBuilder): void {
  const around = 34;
  const { c, s: up } = round(around, 3.1);
  skin(b, around, RINGS.length, (i, j, to, k) => {
    const ring = RINGS[j] ?? 0;
    const top = follow(BACK, ring);
    const middle = (top + SUNK) / 2;
    // The ruff's rim stands out from the cape behind it; its face lies inside the rim.
    const rim = j === 0 ? 0.8 : j === 1 ? 0.97 : j < 4 ? 1.02 : j === 4 ? 0.965 : 1;
    let x = follow(WIDTH, ring) * rim * (c[i] ?? 0);
    const y = middle + (top - middle) * (rim > 1 ? 1.012 : rim) * (up[i] ?? 0);
    // The front rings lean forward as they go down, as the ruff and the chest under it do; that has gone by the middle of the back.
    const lean = 0.5 * (1 - ease(0.6, 1.15, ring));
    const s = ring + lean * (y - 0.32);
    const side = Math.abs(c[i] ?? 0);
    // Flat planes raised on its sides: the upper arm, under a round shoulder, and the thigh, whose front edge slopes forward to the foot.
    const arm = ease(0.6, 0.68, s - 0.16 * (y - 0.34)) * (1 - ease(0.83, 0.89, s)) * (1 - ease(0.5, 0.59, y + 1.6 * (s - 0.76) ** 2));
    const edge = s - 1.41 - 0.62 * (y - 0.31);
    const thigh = ease(-0.004, 0.045, edge);
    const hollow = ease(-0.17, -0.02, edge) * (1 - thigh);
    x += Math.sign(x) * side * (0.05 * arm + 0.074 * thigh * (1 - 0.35 * ease(0.42, 0.6, y)) - 0.022 * hollow);
    to[k] = x;
    to[k + 1] = Math.max(SUNK, y);
    to[k + 2] = HALF - s;
  }, PART.stone);
}

/** The head from inside the cape to the end of the muzzle: at each length its foot, its top and its half width. */
const HEAD: readonly (readonly [s: number, foot: number, top: number, w: number])[] = [
  [0.88, 0.58, 0.745, 0.09], [0.82, 0.57, 0.785, 0.115], [0.75, 0.55, 0.828, 0.135], [0.69, 0.535, 0.856, 0.148], [0.62, 0.52, 0.858, 0.155], [0.56, 0.515, 0.838, 0.156], [0.515, 0.516, 0.818, 0.146], [0.488, 0.518, 0.803, 0.132], [0.47, 0.519, 0.782, 0.118],
  [0.455, 0.52, 0.764, 0.108], [0.42, 0.5225, 0.749, 0.101], [0.38, 0.526, 0.74, 0.097], [0.35, 0.533, 0.73, 0.088], [0.333, 0.545, 0.72, 0.074], [0.3255, 0.565, 0.704, 0.053], [0.323, 0.59, 0.682, 0.028],
];
function head(b: MeshBuilder): void {
  const around = 30;
  const { c, s: up } = round(around, 2.9);
  skin(b, around, HEAD.length, (i, j, to, k) => {
    const [s = 0, foot = 0, top = 0, w = 0] = HEAD[j] ?? [];
    let x = w * (c[i] ?? 0);
    let y = (foot + top) / 2 + ((top - foot) / 2) * (up[i] ?? 0);
    const side = Math.abs(c[i] ?? 0) ** 2;
    // Hollows under the brow for the eyes, a line for the mouth, the lips a little full over it, and the broad nose between two planes (its lines: ./statuary.ts).
    const eye = Math.exp(-(((s - 0.485) / 0.026) ** 2) - ((y - 0.735) / 0.022) ** 2) - 0.6 * Math.exp(-(((s - 0.49) / 0.045) ** 2) - ((y - 0.785) / 0.018) ** 2);
    const mouth = s < 0.45 ? Math.exp(-(((y - 0.592 - 0.1 * (s - 0.33)) / 0.0075) ** 2)) : 0;
    x -= Math.sign(x) * side * (0.024 * eye + 0.012 * mouth);
    if (s < 0.44 && y > 0.68) x *= 1 - 0.42 * ease(0.68, 0.74, y);
    y -= 0.004 * mouth;
    to[k] = x;
    to[k + 1] = y;
    // The chin lies a little behind the lips.
    to[k + 2] = HALF - s - 0.012 * (1 - ease(0.583, 0.6, y)) * (1 - ease(0.34, 0.4, s));
  }, PART.lion);
}

/** A foreleg: it lies along the plinth to the elbow, the paw broader, with three grooves between its toes. */
const FORELEG: readonly Lying[] = [
  [0.022, 0.212, SUNK, 0.285, 0.08], [0.034, 0.212, SUNK, 0.322, 0.091], [0.06, 0.212, SUNK, 0.342, 0.097], [0.1, 0.212, SUNK, 0.349, 0.098], [0.15, 0.212, SUNK, 0.347, 0.094], [0.2, 0.212, SUNK, 0.335, 0.086],
  [0.27, 0.212, SUNK, 0.325, 0.08], [0.42, 0.213, SUNK, 0.33, 0.08], [0.58, 0.214, SUNK, 0.337, 0.082], [0.69, 0.214, SUNK, 0.342, 0.08], [0.75, 0.21, SUNK, 0.332, 0.077], [0.79, 0.204, SUNK, 0.305, 0.07], [0.815, 0.196, SUNK, 0.27, 0.055], [0.825, 0.19, SUNK, 0.24, 0.035],
].map(([s = 0, x = 0, foot = 0, top = 0, w = 0]) => [HALF - s, x, foot, top, w] as const);
const HIND: readonly Lying[] = [
  [1.366, 0.285, SUNK, 0.255, 0.044], [1.378, 0.285, SUNK, 0.28, 0.055], [1.41, 0.285, SUNK, 0.292, 0.063], [1.46, 0.285, SUNK, 0.29, 0.062], [1.51, 0.285, SUNK, 0.276, 0.056], [1.62, 0.287, SUNK, 0.274, 0.053],
  [1.76, 0.287, SUNK, 0.28, 0.053], [1.83, 0.285, SUNK, 0.27, 0.048], [1.855, 0.283, SUNK, 0.25, 0.036],
].map(([s = 0, x = 0, foot = 0, top = 0, w = 0]) => [HALF - s, x, foot, top, w] as const);

function limbs(b: MeshBuilder): void {
  for (const side of [1, -1]) {
    const mirrored = (rings: readonly Lying[]): Lying[] => rings.map(([z, x, foot, top, w]) => [z, side * x, foot, top, w]);
    lying(b, mirrored(FORELEG), 24, 3, PART.stone, (x, y, z) => {
      const s = HALF - z;
      const across = Math.abs(((Math.abs(x) - 0.212) / 0.047 + 10) % 1 - 0.5) * 2;
      return s < 0.17 && y > 0.23 ? -0.013 * ease(0.62, 1, 1 - across) * (1 - ease(0.1, 0.17, s)) : 0;
    });
    lying(b, mirrored(HIND), 14, 3, PART.stone);
    // The ears lie back on the cape behind the ruff.
    const { c, s: up } = round(10, 2.2);
    const wide = [0.4, 0.85, 1, 0.9, 0.5];
    skin(b, 10, wide.length, (i, j, to, k) => {
      const w = wide[j] ?? 0;
      to[k] = side * (0.139 + 0.006 * j + 0.02 * w * (c[i] ?? 0) - 0.1 * w * 0.034 * (up[i] ?? 0));
      to[k + 1] = 0.772 + 0.034 * w * (up[i] ?? 0) - 0.004 * j;
      to[k + 2] = HALF - (0.662 + 0.016 * j);
    }, PART.stone);
  }
  // The tail comes round the left thigh.
  const tail = [[1.88, 0.27, 0.46], [1.905, 0.297, 0.4], [1.915, 0.306, 0.33], [1.915, 0.304, 0.26], [1.91, 0.3, 0.18]] as const;
  const { c, s: up } = round(8, 2);
  skin(b, 8, tail.length, (i, j, to, k) => {
    const [s = 0, x = 0, y = 0] = tail[j] ?? [];
    to[k] = x + 0.028 * (c[i] ?? 0);
    to[k + 1] = y;
    to[k + 2] = HALF - s + 0.026 * (up[i] ?? 0);
  }, PART.stone);
}

let carved: BufferGeometry | undefined;
export function lionForm(): BufferGeometry {
  if (carved) return carved;
  const b = new MeshBuilder();
  trunk(b);
  head(b);
  limbs(b);
  block(b, [LION_SIZE.w / 2, HALF], [0, PLINTH], PART.stone, [0, 0], 0.012);
  carved = boxed(b, LION_SIZE.w, LION_SIZE.h, LION_SIZE.d);
  return carved;
}
