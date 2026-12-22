/** Direct and diffuse light reaching the paving, independent of the camera.
 * Project the actual closed forms used to walk, including the feet, turned
 * pedestals, shallow bevels and glazed cases. Clear glass casts no shadow.
 * A local tile limits each integration to the light pool of one sculpture. */
import { Vector3 } from 'three';
import type { BufferGeometry, Matrix4 } from 'three';

import { KEY, raster } from './occlusion.js';

export interface FloorRect {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
}

export interface Caster {
  readonly geometry: BufferGeometry;
  readonly matrix: Matrix4;
}

export interface Installation {
  readonly x: number;
  readonly z: number;
  readonly floor: number;
  readonly facing: number;
  readonly pieces: readonly Caster[];
}

export const SCALE = 32; // pixels per metre
const N = 192;
const LENGTH = N * N;

/** Separable low-pass filter with zero energy outside the tile. */
function spread(src: Float32Array, r: number, tmp: Float32Array): void {
  function sweep(a: Float32Array, b: Float32Array): void {
    for (let j = 0; j < LENGTH; j += N) {
      let sum = 0;
      for (let i = -r; i < N; i++) {
        if (i + r < N) sum += a[j + i + r] ?? 0;
        if (i > r) sum -= a[j + i - r - 1] ?? 0;
        if (i >= 0) b[j / N + i * N] = sum / (2 * r + 1);
      }
    }
  }
  sweep(src, tmp);
  sweep(tmp, src);
}

/** Red is transmittance. Green is the spill of the overhead lamp.
 * Both are linear. Each work has its own side light in its local frame. */
export function pavingShade(rect: FloorRect, installations: readonly Installation[]): Uint8Array {
  const { width, height } = rect;
  const result = new Uint8Array(width * height * 2);
  for (let j = 0; j < result.length; j += 2) result[j] = 255;
  const foot = new Float32Array(LENGTH), base = new Float32Array(LENGTH);
  const soft = new Float32Array(LENGTH), lamp = new Float32Array(LENGTH);
  const scratch = new Float32Array(LENGTH), halo = new Float32Array(LENGTH);
  const p = new Vector3();
  for (const work of installations) {
    const a = Math.round((work.x - rect.x) * SCALE) - N / 2;
    const b = Math.round((work.z - rect.z) * SCALE) - N / 2;
    const c = Math.cos(work.facing), s = Math.sin(work.facing);
    const dx = (KEY[0] * c + KEY[2] * s) / KEY[1];
    const dz = (KEY[2] * c - KEY[0] * s) / KEY[1];
    foot.fill(0);
    lamp.fill(0);
    soft.fill(0);
    for (const { geometry, matrix } of work.pieces) {
      const index = geometry.getIndex()?.array;
      if (!(index instanceof Uint16Array || index instanceof Uint32Array)) throw new Error('Expected indexed floor caster.');
      const attr = geometry.getAttribute('position');
      const x = new Float32Array(attr.count), z = new Float32Array(attr.count);
      const y = new Float32Array(attr.count);
      let low = Infinity;
      for (let i = 0; i < attr.count; i++) {
        p.fromBufferAttribute(attr, i).applyMatrix4(matrix);
        x[i] = (p.x - rect.x) * SCALE - a - .5;
        z[i] = (p.z - rect.z) * SCALE - b - .5;
        const rise = Math.max(0, p.y - work.floor);
        y[i] = -rise;
        low = Math.min(low, rise);
      }
      if (low < .12) {
        raster(x, z, y, index, N, scratch);
        for (let j = 0; j < LENGTH; j++) {
          const h = scratch[j] ?? -Infinity;
          if (h > -.15) foot[j] = Math.max(foot[j] ?? 0, Math.exp(8 * h));
        }
      }
      for (let i = 0; i < attr.count; i++) {
        x[i] = (x[i] ?? 0) + dx * SCALE * (y[i] ?? 0);
        z[i] = (z[i] ?? 0) + dz * SCALE * (y[i] ?? 0);
      }
      raster(x, z, y, index, N, scratch);
      for (let j = 0; j < LENGTH; j++) {
        const h = scratch[j] ?? -Infinity;
        if (h <= -8) continue;
        const direct = Math.exp(.46 * h);
        lamp[j] = Math.max(lamp[j] ?? 0, direct * direct);
        soft[j] = Math.max(soft[j] ?? 0, direct);
      }
    }
    base.set(foot);
    halo.set(foot);
    spread(foot, 1, scratch);
    spread(base, 3, scratch);
    spread(base, 2, scratch);
    spread(halo, 7, scratch);
    spread(halo, 10, scratch);
    spread(lamp, 2, scratch);
    spread(lamp, 3, scratch);
    spread(soft, 5, scratch);
    spread(soft, 6, scratch);
    for (let j = Math.max(0, -b); j < Math.min(N, height - b); j++) {
      for (let i = Math.max(0, -a); i < Math.min(N, width - a); i++) {
        const k = j * N + i;
        const index = 2 * ((j + b) * width + i + a);
        const fall = Math.min(1, Math.min(i, j, N - 1 - i, N - 1 - j) / 13);
        const contact = .69 * (foot[k] ?? 0) + .33 * (base[k] ?? 0) + .32 * (halo[k] ?? 0);
        const cast = .20 * (lamp[k] ?? 0) + .31 * (soft[k] ?? 0);
        const shade = Math.max(.105, (1 - contact) * (1 - cast * fall));
        result[index] = Math.round((result[index] ?? 255) * shade);
        const u = (i + .5 - N / 2) / SCALE - dx * .23;
        const v = (j + .5 - N / 2) / SCALE - dz * .23;
        const light = Math.exp(-.654 * (u * u + v * v)) * fall;
        result[index + 1] = Math.max(result[index + 1] ?? 0, Math.round(255 * light));
      }
    }
  }
  return result;
}
