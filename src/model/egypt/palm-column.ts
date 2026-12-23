/**
 * The Palm Column of Sahure (Met 543936, gallery 103): a granite shaft that tapers to five cords, above which nine palm fronds stand close together, bend
 * outward and droop at their tips, and carry a broken square block. The record gives its height and the shaft's thickness; the rest is read against them
 * in The Met's picture of it, to about 5 cm.
 */
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { block, boxed, skin, upright } from './loft.js';
import { PART } from './statuary.js';

export const SAHURE = 543936;
export const COLUMN = { w: 1.45, h: 6.3, d: 1.45 } as const;
const FRONDS = 9;
/** Height, radius, and how deep the clefts between the fronds are, as shares of the whole height, of the width and of the radius. */
const PALM = [
  [0.688, 0.284, 0.02], [0.73, 0.29, 0.06], [0.79, 0.322, 0.09], [0.85, 0.375, 0.12], [0.9, 0.428, 0.15], [0.935, 0.474, 0.19], [0.955, 0.5, 0.23], [0.961, 0.488, 0.26], [0.945, 0.43, 0.29],
] as const;

let cut: BufferGeometry | undefined;
export function palmColumn(): BufferGeometry {
  if (cut) return cut;
  const b = new MeshBuilder();
  const ring = (y: number, r: number): readonly [number, number, number, number, number] => [y, 0, 0, r, r];
  upright(b, [ring(0, 0.31), ring(0.003, 0.318), ring(0.3, 0.309), ring(0.617, 0.292), ring(0.62, 0.303), ring(0.69, 0.3), ring(0.692, 0.27)], 20, 2, PART.palm);
  const around = FRONDS * 4;
  skin(b, around, PALM.length, (i, j, to, k) => {
    const [y = 0, r = 0, cleft = 0] = PALM[j] ?? [];
    const a = (2 * Math.PI * i) / around;
    // A frond's back is round, its edges meet in a cleft, and its tip is an arch.
    const across = Math.abs(((i % 4) - 2) / 2);
    const out = r * (1 - cleft * across ** 2);
    to[k] = out * Math.cos(a);
    to[k + 1] = y - (y > 0.93 ? 0.022 * across ** 2 : 0);
    to[k + 2] = out * Math.sin(a);
  }, PART.palm);
  block(b, [0.29, 0.29], [0.93, 1], PART.ground, [0, 0], 0.012);
  cut = boxed(b, 1, 1, 1);
  return cut;
}
