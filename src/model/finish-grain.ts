/**
 * One seamless tile shared by architectural finishes. Red is the cloudy colour of stone, green
 * follows its veins, blue gives small mineral flecks and alpha is grain along the length of a
 * piece of wood. These are linear material parameters sampled in metres, independent of the view.
 */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

import { seededRandom } from './lib/organic.js';
import { texelsOf } from './prepared.js';
import { TERRAZZO_SIDE, terrazzoTexels } from './terrazzo.js';

const SIDE = 256;
const frac = (x: number): number => x - Math.floor(x);
const smooth = (t: number): number => t * t * (3 - 2 * t);
const byte = (x: number): number => Math.min(255, Math.max(0, Math.round(x * 255)));

/** Interpolate between neighbouring knots of a periodic field. */
function field(knots: Float32Array, x: number, y: number, n: number): number {
  const u = x * n;
  const v = y * n;
  const ix = Math.floor(u);
  const iy = Math.floor(v);
  const tx = smooth(frac(u));
  const ty = smooth(frac(v));
  const a = ix & (n - 1), b = (ix + 1) & (n - 1);
  const first = (iy & (n - 1)) * SIDE, next = ((iy + 1) & (n - 1)) * SIDE;
  const upper = (knots[first + a] ?? 0) * (1 - tx) + (knots[first + b] ?? 0) * tx;
  const lower = (knots[next + a] ?? 0) * (1 - tx) + (knots[next + b] ?? 0) * tx;
  return upper * (1 - ty) + lower * ty;
}

export function makeGrain(): DataTexture {
  const random = seededRandom(1902);
  const knots = Float32Array.from({ length: SIDE * SIDE }, () => random() - 0.5);
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let j = 0; j < SIDE; j++) {
    for (let i = 0; i < SIDE; i++) {
      const x = i / SIDE, y = j / SIDE;
      const broad = field(knots, x, y, 4);
      const middle = field(knots, x, y, 16);
      const fine = field(knots, x, y, 64);
      const grit = random() - .5;
      const drift = broad * .23 + middle * .08 + fine * .025 + grit * .005;
      const vein = Math.abs(field(knots, x + drift, y + drift * .45, 8) + .16 * fine);
      const grain = 2 * Math.PI * (y * 23 + drift * 1.6);
      const index = 4 * (j * SIDE + i);
      data[index] = byte(.5 + broad * .63 + middle * .36 + fine * .24 + grit * .13);
      data[index + 1] = byte(.72 * Math.exp(-vein * 37) + .28 * Math.exp(-vein * 7));
      data[index + 2] = byte(.5 + grit * .86 + fine * .34);
      data[index + 3] = byte(.5 + .16 * Math.sin(grain) + .1 * Math.cos(3 * grain) + .42 * broad + .14 * grit);
    }
  }
  return tiled(data, SIDE, 4);
}

function tiled(texels: Uint8Array, side: number, anisotropy: number): DataTexture {
  const texture = new DataTexture(texels, side, side);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

let shared: DataTexture | undefined;
export function grainTile(): DataTexture {
  return shared ??= makeGrain();
}

/** The name a helper's texels of the terrazzo floors' tile go by (./prepared.ts). */
export const TERRAZZO = 'terrazzo';
let marble: DataTexture | undefined;
/** The terrazzo floors' own tile (./terrazzo.ts), read in the grain's place. */
export function terrazzoTile(): DataTexture {
  return marble ??= tiled(texelsOf(TERRAZZO, terrazzoTexels), TERRAZZO_SIDE, 8);
}
