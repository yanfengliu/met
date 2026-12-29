/**
 * Where the fountains' jets land, for the pool (./pool-shader.ts), worked out from the clock. `LANDINGS` is a small table, one column to a jet and one row to a
 * moment, the first now and each next one `AGE` seconds earlier, since foam lies where water landed a while ago. In each place stand how far from the middle the
 * water lands in metres, how hard it lands from 0 to 1, and the heights the nozzle could throw water at that moment and when the landing water left it.
 * Keeping the last height lets the mirror blend heights between jets before taking a square root. `SPUME` groups four neighbours into one soft heap of foam
 * and spray where the hard ones come down so close to the middle that the way round tells them apart no longer.
 */
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat, RepeatWrapping } from 'three';

import { FOUNTAIN_JETS } from '../model/frame.js';
import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { JET_HIGH, jetAngle, jetAt, jetHeight, jetLanded } from '../model/site/jets.js';
import { FOUNTAINS_AT } from './presence.js';

export const AGES = 7;
export const AGE = 0.35;

/** Neighbouring jets to a heap, and how many heaps that makes. */
const TOGETHER = 4;
export const HEAPS = FOUNTAIN_JETS / TOGETHER;

const table = new Uint16Array(FOUNTAIN_JETS * AGES * 4);
/** A tight cluster spreads its spray about 36 cm from the hits, an estimate from Hałun 2023. */
export const SPRAY_RADIUS_SQ = 0.13;
/** Four numbers to a heap: its middle, x and z in the fountain's own metres, peak density and squared radius. */
const heaps = new Float32Array(HEAPS * 4);
let tile: DataTexture | null = null;
let at = NaN;

function fill(seconds: number): void {
  for (let row = 0; row < AGES; row += 1) {
    for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
      const a = jetAngle(k);
      const then = seconds - row * AGE;
      const flight = jetLanded(a, then, JET_LIP - POOL_Y);
      const height = jetHeight(a, then - flight);
      const out = jetAt(height, flight)[0];
      table.set([out, Math.sqrt(height / JET_HIGH), jetHeight(a, then), height].map((v) => DataUtils.toHalfFloat(v)), 4 * (row * FOUNTAIN_JETS + k));
      if (row === 0) heap(k, out * Math.cos(a), -out * Math.sin(a), height / JET_HIGH);
    }
  }
}

let [sum, x, z, square] = [0, 0, 0, 0];

/** Takes jet `k` into its heap; each fourth one closes it. */
function heap(k: number, atX: number, atZ: number, hard: number): void {
  const amount = hard;
  sum += amount;
  x += amount * atX;
  z += amount * atZ;
  square += amount * (atX * atX + atZ * atZ);
  if (k % TOGETHER !== TOGETHER - 1) return;
  // When the impacts separate they still throw up only as much spray. Widen the patch and lower its peak in step.
  const area = SPRAY_RADIUS_SQ + 1.2 * (square / sum - (x / sum) ** 2 - (z / sum) ** 2);
  heaps.set([x / sum, z / sum, sum * SPRAY_RADIUS_SQ / area, area], 4 * Math.floor(k / TOGETHER));
  sum = x = z = square = 0;
}

function refresh(): void {
  if (at === FOUNTAINS_AT.value) return;
  at = FOUNTAINS_AT.value;
  fill(at);
  if (tile !== null) tile.needsUpdate = true;
}

/** Both for the water's moment, as a shader's uniforms. */
export const LANDINGS = {
  get value(): DataTexture {
    if (tile === null) {
      tile = new DataTexture(table, FOUNTAIN_JETS, AGES, RGBAFormat, HalfFloatType);
      tile.name = 'fountain-landings';
      tile.wrapS = RepeatWrapping;
      tile.minFilter = tile.magFilter = LinearFilter;
      tile.needsUpdate = true;
    }
    refresh();
    return tile;
  },
};
export const SPUME = {
  get value(): Float32Array {
    refresh();
    return heaps;
  },
};
