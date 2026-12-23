/** The inverse of scripts/met-paintings-codec.ts. Each block is a four-colour sRGB palette and 16 two-bit indices. */
import type { Shaped } from './picture-window.js';

export const SAMPLE_SIDE = 128;

/** Precompute the four 8-bit colours between every pair of channel
 * endpoints. Expand each endpoint before interpolation, as in the encoder. */
function channel(bits: 5 | 6): Uint8Array {
  const n = 1 << bits;
  const values = new Uint8Array(4 * n * n);
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      const low = Math.round(a * 255 / (n - 1)), high = Math.round(b * 255 / (n - 1));
      for (let k = 0; k < 4; k++) values[(a * n + b) * 4 + k] = Math.round(((3 - k) * low + k * high) / 3);
    }
  }
  return values;
}

const redBlue = channel(5), green = channel(6);

/** An atlas of works, `width` by `height` texels: each one's packed samples, and the column and row of its slot. */
export interface Atlas {
  readonly width: number;
  readonly height: number;
  readonly works: readonly (readonly [packed: string, col: number, row: number])[];
  /** The pictures among them that are no rectangles, whose corners are gilded once the samples are unpacked (./picture-window.ts `gild`). */
  readonly shaped?: readonly Shaped[];
}

/** The atlas's texels, four sRGB bytes each. */
export function drawAtlas({ width, height, works }: Atlas): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  const view = new DataView(data.buffer);
  for (const [packed, col, row] of works) writeSamples(packed, view, width, col, row);
  return data;
}

/** Write each grid straight into its slot. DataView's big-endian writes keep the RGBA byte order on every platform. */
export function writeSamples(packed: string, target: DataView, width: number, col: number, row: number): void {
  const bytes = atob(packed);
  if (bytes.length !== SAMPLE_SIDE * SAMPLE_SIDE / 2) throw new Error('Incorrect painting sample count.');
  const palette = new Uint32Array(4);
  let i = 0;
  for (let y = row * SAMPLE_SIDE; y < (row + 1) * SAMPLE_SIDE; y += 4) {
    for (let x = col * SAMPLE_SIDE; x < (col + 1) * SAMPLE_SIDE; x += 4) {
      const lo = bytes.charCodeAt(i++) | (bytes.charCodeAt(i++) << 8);
      const hi = bytes.charCodeAt(i++) | (bytes.charCodeAt(i++) << 8);
      const r = ((lo >> 11) * 32 + (hi >> 11)) * 4;
      const g = (((lo >> 5) & 63) * 64 + ((hi >> 5) & 63)) * 4;
      const b = ((lo & 31) * 32 + (hi & 31)) * 4;
      for (let k = 0; k < 4; k++) {
        palette[k] = ((redBlue[r + k] ?? 0) << 24) | ((green[g + k] ?? 0) << 16) | ((redBlue[b + k] ?? 0) << 8) | 255;
      }
      for (let j = 0; j < 4; j++) {
        const indices = bytes.charCodeAt(i++);
        const offset = ((y + j) * width + x) * 4;
        target.setUint32(offset, palette[indices & 3] ?? 0);
        target.setUint32(offset + 4, palette[(indices >> 2) & 3] ?? 0);
        target.setUint32(offset + 8, palette[(indices >> 4) & 3] ?? 0);
        target.setUint32(offset + 12, palette[indices >> 6] ?? 0);
      }
    }
  }
}
