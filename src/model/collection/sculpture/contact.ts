/** Contact and cast shadow on a museum pedestal, in its plan coordinates. Compute a
 * blurred footprint from the actual carving twice, underneath and along the aimed light.
 * Work on the retained coarse mesh so the shadow cannot jump as a visitor approaches.
 * A worker draws it while the page starts (src/viewer/help.ts). No three.js here. */
import type { BufferGeometry } from 'three';
import { KEY, raster } from './occlusion.js';
import { clamp } from './vec.js';
import type { Size } from '../types.js';

export const SHADOW_SIDE = 128;
const N = SHADOW_SIDE;

/** Normalized sliding box. Empty space beyond the edge of the stand has zero coverage. */
function spread(field: Float32Array, r: number): Float32Array {
  const pass = (p: Float32Array): Float32Array => {
    const q = new Float32Array(p.length);
    for (let j = 0; j < N; j++) {
      let sum = 0;
      for (let i = -r; i < N; i++) {
        if (i + r < N) sum += p[j * N + i + r] ?? 0;
        if (i > r) sum -= p[j * N + i - r - 1] ?? 0;
        if (i >= 0) q[i * N + j] = sum / (2 * r + 1);
      }
    }
    return q;
  };
  return pass(pass(field));
}

/** A carving on its stand: its unit mesh, its size and the stand's in metres, its offset from the stand's middle and the turn between them. */
export interface Footing {
  readonly position: Float32Array;
  readonly index: Uint16Array | Uint32Array;
  readonly size: Size;
  readonly base: Size;
  readonly offset: readonly [number, number];
  readonly turn: number;
}

export function footing(g: BufferGeometry, size: Size, base: Size, offset: readonly [number, number] = [0, 0], turn = 0): Footing {
  const position = g.getAttribute('position').array;
  const index = g.getIndex()?.array;
  if (!(position instanceof Float32Array) || !(index instanceof Uint32Array || index instanceof Uint16Array)) throw new Error('Expected indexed sculpture');
  return { position, index, size, base, offset, turn };
}

export function shadowOf({ position, index, size, base, offset: [ox, oz], turn }: Footing): Uint8Array {
  const c = Math.cos(turn), s = Math.sin(turn);
  const count = position.length / 3;
  const x = new Float32Array(count), z = new Float32Array(count), depth = new Float32Array(count);
  const project = (dx: number, dz: number): Float32Array => {
    for (let i = 0; i < count; i++) {
      const h = size.h * (position[3 * i + 1] ?? 0);
      const a = ox + size.w * (position[3 * i] ?? 0) - dx * h, b = oz + size.d * (position[3 * i + 2] ?? 0) - dz * h;
      x[i] = N * (.5 + (c * a - s * b) / base.w) - .5;
      z[i] = N * (.5 + (s * a + c * b) / base.d) - .5;
      depth[i] = -h;
    }
    const top = new Float32Array(N * N);
    raster(x, z, depth, index, N, top);
    return top;
  };
  const below = project(0, 0);
  // The physical arris of a bearing can fall anywhere within a pixel.
  // Carry some of its nearest contact into all eight neighbours of
  // the mask, including the diagonals at corners. Keep the gentler
  // falloff for cloth and other parts with an air gap.
  const source = below.map(d => Math.exp(38 * d));
  const foot = spread(source, 1);
  for (let i = N + 1; i < foot.length - N - 1; i++) {
    if ((source[i] ?? 0) < .95 || i % N === 0 || (i + 1) % N === 0) continue;
    for (let j = i - N; j <= i + N; j += N)
      for (let k = j - 1; k <= j + 1; k++) foot[k] = Math.max(foot[k] ?? 0, .455);
  }
  const bounce = spread(spread(below.map(d => Math.exp(7 * d)), 5), 6);
  const cast = project(KEY[0] / KEY[1], KEY[2] / KEY[1]);
  const contact = spread(cast.map(d => Math.exp(11 * d)), 2);
  const lamp = spread(spread(cast.map(d => Math.exp(.8 * d) * (1 - Math.exp(11 * d))), 4), 8);
  return Uint8Array.from(foot, (v, i) => Math.round(255 * clamp(
    1 - .46 * v - .34 * (bounce[i] ?? 0) - .23 * (contact[i] ?? 0) - .27 * (lamp[i] ?? 0), .047, 1)));
}
