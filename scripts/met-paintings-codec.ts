/**
 * A compact colour grid for a public-domain painting. Each 4 × 4 block has two RGB565 endpoints and one two-bit index
 * per cell. Indices 0 through 3 interpolate from the first colour to the second in sRGB. A 128 × 128 grid takes 8192 bytes.
 * The endpoints start at the two farthest colours and are fitted again to the assigned indices by least squares.
 * Only the offline sampler does this fitting. The page expands the palette directly into the painting atlas.
 */
import { createHash } from 'node:crypto';

import type { PlaceholderEntry } from '../src/model/collection/types.js';
import type * as Work from '../src/model/galleries/wall-work.js';
import type { Bins } from './met-catalogue-rules.js';
import type { Cached } from './met-catalogue-run.js';

const { sampledWallWork } = await import(new URL('../src/model/galleries/wall-work.ts', import.meta.url).href) as typeof Work;
export { sampledWallWork };

export const SIDE = 128;
const BLOCK = 4;

export function verifiedSource(entry: PlaceholderEntry, cached: Cached | null): Cached {
  const { image, id } = entry;
  if (!entry.publicDomain || !image || (!(entry.kind === 'frame' && entry.grid) && !sampledWallWork(entry))) throw new Error(`Object ${String(id)} has no eligible public-domain painting.`);
  if (cached === null || cached.status !== 200 || cached.url !== image.url || createHash('sha256').update(cached.body).digest('hex').slice(0, 16) !== image.sha256) {
    throw new Error(`Object ${String(id)} has no matching cached source. Check research/cache/met-api.`);
  }
  return cached;
}

// A narrow panel can be shorter than the grid (437774 is 596 × 80). On that axis only,
// fill the gaps after each source pixel up to the next, without moving any populated bins.
// sampleImage puts pixel p in floor(p * SIDE / size), so the last pixel up to this cell is:
function sourceBin(cell: number, size: number): number {
  if (size >= SIDE) return cell;
  const pixel = Math.ceil(((cell + 1) * size) / SIDE) - 1;
  return Math.floor((pixel * SIDE) / size);
}

/** Mean sRGB in each bin, in the sampler's order from the upper left. */
export function sampledColours(bins: Bins): Uint8Array {
  if (bins.n !== SIDE || bins.counts.length !== SIDE * SIDE || bins.sums.length !== SIDE * SIDE * 3) throw new Error('Unexpected painting grid dimensions.');
  const rgb = new Uint8Array(bins.sums.length);
  for (let i = 0; i < bins.counts.length; i++) {
    const bin = sourceBin(Math.floor(i / SIDE), bins.height) * SIDE + sourceBin(i % SIDE, bins.width);
    for (let c = 0; c < 3; c++) {
      const value = (bins.sums[3 * bin + c] ?? NaN) / (bins.counts[bin] ?? 0);
      if (!Number.isFinite(value) || value < 0 || value > 255) throw new Error('Invalid or empty colour sample.');
      rgb[3 * i + c] = Math.round(value);
    }
  }
  return rgb;
}

type RGB = [number, number, number];
const quantize = (v: number, m: number): number => Math.round(Math.max(0, Math.min(255, v)) * m / 255);
const as565 = ([r, g, b]: RGB): number => (quantize(r, 31) << 11) | (quantize(g, 63) << 5) | quantize(b, 31);
const from565 = (c: number): RGB => [Math.round((c >> 11) * 255 / 31), Math.round(((c >> 5) & 63) * 255 / 63), Math.round((c & 31) * 255 / 31)];

/** Endpoints of the longest line segment between any two samples. */
function span(colours: readonly RGB[]): [RGB, RGB] {
  let max = -1;
  let ends: [RGB, RGB] = [[0, 0, 0], [0, 0, 0]];
  for (const [i, a] of colours.entries()) {
    for (let j = 0; j < i; j++) {
      const b = colours[j];
      if (!b) continue;
      const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (d > max) {
        max = d;
        ends = [a, b];
      }
    }
  }
  return ends;
}

/** Alternate between projecting cells onto the palette and refining it. The two extreme cells move with the fitted endpoints, so the stopping error is approximate. */
function encodeBlock(colours: readonly RGB[], out: Buffer, offset: number): void {
  const ends = span(colours);
  let best = Infinity;
  for (let pass = 0; pass < 4; pass++) {
    const lo = as565(ends[0]);
    const hi = as565(ends[1]);
    const a = from565(lo);
    const b = from565(hi);
    const dr = b[0] - a[0];
    const dg = b[1] - a[1];
    const db = b[2] - a[2];
    const scale = 3 / (dr * dr + dg * dg + db * db || 1);
    const left: RGB = [0, 0, 0];
    const right: RGB = [0, 0, 0];
    let xx = 0, xy = 0, yy = 0, indices = 0, error = 0;
    for (const [i, rgb] of colours.entries()) {
      const y = Math.max(0, Math.min(3, Math.round(((rgb[0] - a[0]) * dr + (rgb[1] - a[1]) * dg + (rgb[2] - a[2]) * db) * scale)));
      const x = 3 - y;
      indices |= y << (2 * i);
      xx += x * x;
      xy += x * y;
      yy += y * y;
      for (const c of [0, 1, 2] as const) {
        error += (rgb[c] - Math.round((x * a[c] + y * b[c]) / 3)) ** 2;
        left[c] += x * rgb[c];
        right[c] += y * rgb[c];
      }
    }
    if (error >= best) break;
    best = error;
    out.writeUInt16LE(lo, offset);
    out.writeUInt16LE(hi, offset + 2);
    out.writeUInt32LE(indices >>> 0, offset + 4);
    const det = xx * yy - xy * xy;
    if (det === 0) break;
    for (const c of [0, 1, 2] as const) {
      ends[0][c] = 3 * (yy * left[c] - xy * right[c]) / det;
      ends[1][c] = 3 * (xx * right[c] - xy * left[c]) / det;
    }
  }
}

export function packSamples(rgb: Uint8Array): string {
  if (rgb.length !== SIDE * SIDE * 3) throw new Error('Unexpected painting sample count.');
  const out = Buffer.alloc(SIDE * SIDE / 2);
  let offset = 0;
  for (let y = 0; y < SIDE; y += BLOCK) {
    for (let x = 0; x < SIDE; x += BLOCK) {
      const block: RGB[] = [];
      for (let j = 0; j < BLOCK; j++) {
        for (let i = 0; i < BLOCK; i++) {
          const k = 3 * ((y + j) * SIDE + x + i);
          block.push([rgb[k] ?? 0, rgb[k + 1] ?? 0, rgb[k + 2] ?? 0]);
        }
      }
      encodeBlock(block, out, offset);
      offset += 8;
    }
  }
  return out.toString('base64');
}
