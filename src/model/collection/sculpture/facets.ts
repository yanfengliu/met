/** A millimetre-scale height field derived from the existing stone grain.
 * Store its slopes at texel centres. Taking screen derivatives of the tiny
 * pits instead makes flat squares two pixels wide in glancing light. */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { grainTile } from '../../finish-grain.js';

export const CRYSTAL_FREQUENCY = 6.83;

/** Slopes per metre in RG, the original flecks in B and slope energy
 * in A. A filtered mip keeps the variance that the averaged slope lost. */
export function makeFacets(): DataTexture {
  const { width, height, data } = grainTile().image;
  if (!(data instanceof Uint8Array)) throw new Error('Expected byte mineral data');
  const h = new Float32Array(width * height);
  const pixels = new Uint8Array(4 * h.length);
  for (let j = 0; j < h.length; j++) {
    const fleck = data[4 * j + 2] ?? 128;
    const b = fleck / 255 - .5;
    const r = (data[4 * j] ?? 128) / 255 - .5;
    h[j] = .000083 * b + .000054 * r - .000088 * Math.max(0, -.265 - b);
    pixels[4 * j + 2] = fleck;
  }
  const sample = (x: number, y: number): number =>
    h[((y + height) % height) * width + (x + width) % width] ?? 0;
  const encode = (slope: number) => Math.min(255, Math.max(0, Math.round(slope * 512) + 128));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const dx = (sample(x + 1, y) - sample(x - 1, y)) * width * CRYSTAL_FREQUENCY * .5;
    const dy = (sample(x, y + 1) - sample(x, y - 1)) * height * CRYSTAL_FREQUENCY * .5;
    const j = (y * width + x) * 4;
    pixels[j] = encode(dx);
    pixels[j + 1] = encode(dy);
    pixels[j + 3] = Math.min(255, Math.round(4096 * (dx * dx + dy * dy)));
  }
  const map = new DataTexture(pixels, width, height);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

let shared: DataTexture | undefined;

export function facets(): DataTexture {
  return shared ??= makeFacets();
}
