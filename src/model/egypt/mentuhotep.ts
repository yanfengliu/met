/**
 * Nebhepetre Mentuhotep II in the jubilee garment (Met 544008, gallery 104), sandstone, two and a half metres high: his feet together on the rough block
 * that was sunk in the ground, a short pale mantle from the knees to the neck that wraps his crossed arms to the fists, and the stump of the red crown.
 * Read from The Met's picture of it against the record's height, to about 2 cm; how deep it is comes from the record.
 */
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { block, boxed, lying, skin, upright, type Ring } from './loft.js';
import { PART } from './statuary.js';

export const MENTUHOTEP = 544008;
export const KING = { w: 0.5, h: 2.529, d: 0.47 } as const;

let cut: BufferGeometry | undefined;
export function kingForm(): BufferGeometry {
  if (cut) return cut;
  const b = new MeshBuilder();
  block(b, [0.21, 0.215], [0, 0.605], PART.ground, [0, 0.005], 0.03);
  for (const side of [1, -1]) {
    lying(b, [[-0.12, side * 0.078, 0.59, 0.71, 0.05], [-0.04, side * 0.078, 0.59, 0.77, 0.062], [0.06, side * 0.08, 0.59, 0.72, 0.066], [0.16, side * 0.084, 0.59, 0.665, 0.072], [0.215, side * 0.084, 0.59, 0.645, 0.066]], 10, 2.6, PART.stone);
    upright(b, [[0.68, side * 0.073, -0.04, 0.072, 0.074, 0.075], [0.8, side * 0.073, -0.04, 0.073, 0.076, 0.08], [1.03, side * 0.077, -0.032, 0.077, 0.094, 0.086], [1.13, side * 0.079, -0.03, 0.079, 0.106, 0.085], [1.26, side * 0.08, -0.03, 0.08, 0.095, 0.09]], 12, 2.4, PART.stone);
  }
  // A slab joins the legs behind and runs up his back.
  block(b, [0.1, 0.05], [0.6, 2.08], PART.ground, [0, -0.17], 0.01);
  upright(b, [
    [1.228, 0, -0.02, 0.153, 0.124, 0.12], [1.236, 0, -0.02, 0.163, 0.133, 0.128], [1.42, 0, -0.02, 0.177, 0.137, 0.135], [1.592, 0, -0.02, 0.192, 0.138, 0.14], [1.612, 0, -0.02, 0.204, 0.14, 0.142], [1.65, 0, -0.02, 0.236, 0.142, 0.144],
    [1.76, 0, -0.02, 0.244, 0.142, 0.143], [1.99, 0, -0.02, 0.243, 0.13, 0.14], [2.06, 0, -0.02, 0.226, 0.11, 0.125], [2.103, 0, -0.02, 0.172, 0.088, 0.1], [2.128, 0, -0.02, 0.1, 0.07, 0.08],
  ], 22, 2.7, PART.robe);
  // Under the mantle his forearms cross, the right one in front; the bare fists come out of it, closed on what they held.
  for (const [side, over] of [[-1, 0.028], [1, 0]] as const) {
    const [ex, ey, fx, fy] = [side * 0.196, 1.672, side * -0.092, 1.826 + (side > 0 ? 0.036 : 0)] as const;
    const long = Math.hypot(fx - ex, fy - ey), ux = (fx - ex) / long, uy = (fy - ey) / long;
    // Along it: how far, half as high as it is, and how far it stands out of the chest.
    const limb = (rings: readonly (readonly [number, number, number])[], around: number, part: number): void => {
      skin(b, around, rings.length, (i, j, put, k) => {
        const [t = 0, r = 0, out = 0] = rings[j] ?? [];
        const a = (2 * Math.PI * (i + 0.5)) / around;
        put[k] = ex + ux * t - uy * r * Math.cos(a);
        put[k + 1] = ey + uy * t + ux * r * Math.cos(a);
        put[k + 2] = 0.095 + over + out * Math.sin(a);
      }, part);
    };
    limb([[-0.03, 0.03, 0.02], [0, 0.057, 0.036], [0.12, 0.061, 0.052], [long - 0.075, 0.049, 0.046], [long - 0.052, 0.043, 0.04]], 10, PART.robe);
    limb([[long - 0.07, 0.036, 0.034], [long - 0.04, 0.044, 0.046], [long + 0.005, 0.058, 0.056], [long + 0.045, 0.056, 0.052], [long + 0.066, 0.03, 0.03]], 10, PART.stone);
  }
  const face: readonly Ring[] = [
    [2.09, 0, 0.0, 0.078, 0.07, 0.07], [2.135, 0, 0.0, 0.07, 0.07, 0.07], [2.142, 0, 0.012, 0.062, 0.096, 0.08], [2.165, 0, 0.012, 0.084, 0.106, 0.09], [2.19, 0, 0.012, 0.094, 0.106, 0.1], [2.2, 0, 0.012, 0.096, 0.099, 0.1],
    [2.212, 0, 0.012, 0.099, 0.106, 0.1], [2.24, 0, 0.012, 0.103, 0.1, 0.1], [2.262, 0, 0.012, 0.103, 0.09, 0.1], [2.282, 0, 0.012, 0.105, 0.102, 0.1], [2.31, 0, 0.012, 0.106, 0.1, 0.1],
  ];
  upright(b, face, 16, 2.2, PART.stone);
  upright(b, [[2.202, 0, 0.105, 0.021, 0.024, 0.02], [2.212, 0, 0.108, 0.026, 0.032, 0.02], [2.232, 0, 0.104, 0.016, 0.024, 0.02], [2.285, 0, 0.096, 0.01, 0.016, 0.015]], 8, 2.4, PART.stone);
  for (const side of [1, -1]) block(b, [0.012, 0.028], [2.2, 2.29], PART.stone, [side * 0.112, 0.0], 0.006);
  // The crown flares upward and is broken off, highest at the back.
  upright(b, [[2.292, 0, 0.0, 0.106, 0.113, 0.11], [2.3, 0, 0.0, 0.113, 0.121, 0.12], [2.37, 0, -0.004, 0.121, 0.124, 0.126], [2.452, 0, -0.01, 0.144, 0.14, 0.145], [2.474, 0, -0.012, 0.148, 0.142, 0.148], [2.5, 0, -0.03, 0.09, 0.08, 0.11], [2.529, 0, -0.05, 0.045, 0.036, 0.06]], 16, 2.1, PART.stone);
  cut = boxed(b, KING.w, KING.h, KING.d);
  return cut;
}
