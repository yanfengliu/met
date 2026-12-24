/**
 * Two small tiles the fountains' shaders read, made once in code. `waveTile`: a square of water with waves of every way and many lengths on it, its slopes in red
 * and green, half their square in blue (what a pixel that holds many waves has lost of them) and the height in alpha. `chanceTile`: rows of numbers without any
 * order, which a shader reads along as a smooth random line, four at a time.
 */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

import { seeded } from './random.js';

const SIDE = 128;
const WAVES = 26;
/** What a slope of 1 in the tile's bytes stands for: the waves lean 0.33 on average, taken root over square. */
export const WAVE_LEAN = 1.25;

function makeWaves(): DataTexture {
  const random = seeded(6021);
  const [lean, across, height] = [new Float32Array(SIDE * SIDE), new Float32Array(SIDE * SIDE), new Float32Array(SIDE * SIDE)];
  const [cos, sin] = [new Float64Array(SIDE), new Float64Array(SIDE)];
  for (let w = 0; w < WAVES; w += 1) {
    // Whole waves to the tile, so it repeats; the longer ones first, as many leaning one way as another.
    const long = 2 + 12 * (w / WAVES) ** 1.4;
    const way = 2.399963 * w + 0.5 * random();
    const [u, v] = [Math.round(long * Math.cos(way)), Math.round(long * Math.sin(way))];
    const k = Math.hypot(u, v);
    if (k === 0) continue;
    const steep = 0.33 * Math.sqrt(2 / WAVES) * (0.7 + 0.6 * random());
    const phase = 2 * Math.PI * random();
    const [alongU, alongV, up] = [((steep * u) / k) * Math.SQRT2, ((steep * v) / k) * Math.SQRT2, steep / k];
    for (let i = 0; i < SIDE; i += 1) {
      cos[i] = Math.cos((2 * Math.PI * u * i) / SIDE);
      sin[i] = Math.sin((2 * Math.PI * u * i) / SIDE);
    }
    for (let j = 0; j < SIDE; j += 1) {
      const row = phase + (2 * Math.PI * v * j) / SIDE;
      const cosRow = Math.cos(row);
      const sinRow = Math.sin(row);
      for (let i = 0; i < SIDE; i += 1) {
        const at = j * SIDE + i;
        const a = cos[i] ?? 0;
        const b = sin[i] ?? 0;
        const c = cosRow * a - sinRow * b;
        lean[at] = (lean[at] ?? 0) + alongU * c;
        across[at] = (across[at] ?? 0) + alongV * c;
        height[at] = (height[at] ?? 0) + up * (sinRow * a + cosRow * b);
      }
    }
  }
  const data = new Uint8Array(4 * SIDE * SIDE);
  const byte = (x: number): number => Math.min(255, Math.max(0, Math.round(255 * x)));
  for (let at = 0; at < SIDE * SIDE; at += 1) {
    const x = (lean[at] ?? 0) / WAVE_LEAN;
    const y = (across[at] ?? 0) / WAVE_LEAN;
    data[4 * at] = byte(0.5 + 0.5 * x);
    data[4 * at + 1] = byte(0.5 + 0.5 * y);
    data[4 * at + 2] = byte(Math.sqrt((x * x + y * y) / 2));
    data[4 * at + 3] = byte(0.5 + 4 * (height[at] ?? 0));
  }
  const tile = new DataTexture(data, SIDE, SIDE);
  tile.name = 'fountain-waves';
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.magFilter = LinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 8;
  tile.needsUpdate = true;
  return tile;
}

/** Numbers along a row, and rows. */
export const CHANCES = 256;
export const ROWS = 64;

function makeChances(): DataTexture {
  const random = seeded(977);
  const data = new Uint8Array(4 * CHANCES * ROWS);
  for (let at = 0; at < data.length; at += 1) data[at] = Math.floor(256 * random());
  const tile = new DataTexture(data, CHANCES, ROWS);
  tile.name = 'fountain-chances';
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.minFilter = tile.magFilter = LinearFilter;
  tile.needsUpdate = true;
  return tile;
}

let waves: DataTexture | undefined;
export const waveTile = (): DataTexture => (waves ??= makeWaves());

let chances: DataTexture | undefined;
export const chanceTile = (): DataTexture => (chances ??= makeChances());
