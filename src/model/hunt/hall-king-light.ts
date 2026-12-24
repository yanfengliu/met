/**
 * How much of the seated king's front lamp (./lamps.ts, KING_LAMPS) reaches each point of his own stone: his head keeps it off his throat, his lappets and his hands off what
 * lies behind them. Reckoned once as he is cut, in his own metres (./hall-king.ts), from the lamp's place over him. Worker-safe.
 */
import type { Lamp } from '../lamps.js';
import { raster } from '../collection/sculpture/occlusion.js';
import { norm, sub } from '../collection/sculpture/vec.js';
import type { V3 } from '../collection/sculpture/vec.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { KING } from './hall-dims.js';

/** The heights over the floor of the platform he sits on and of the level his own metres count from. */
export const PLATFORM_HIGH = 0.345, LEVEL = PLATFORM_HIGH + 0.12;
const DRAWS = 6;

/** A place of the hall in his own metres: x to his left, which is east, y from his level, z forward, which is south. */
export const toKing = ([x, y, z]: V3): V3 => [z - NAVE_MID_Z, y - MAIN - LEVEL, KING.back - x];

export function lampShare(position: Float32Array, normal: Float32Array, index: Uint32Array, size: number, from: Lamp): Float32Array {
  const lamp = toKing([from.x, from.y, from.z]);
  const n = position.length / 3;
  const share = new Float32Array(n), weight = new Float32Array(n), depth = new Float32Array(size * size);
  const [u, v, w] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const middle: V3 = [0, 1.6, 0.93];
  const scale = (size - 4) / 3.4;
  for (let s = 0; s < DRAWS; s += 1) {
    const [r, a] = [from.radius * Math.sqrt((s + 0.5) / DRAWS), 2.399963 * s];
    const way = norm(sub([lamp[0] + r * Math.cos(a), lamp[1], lamp[2] + r * Math.sin(a)], middle));
    // Seen from the lamp: two axes across the way there, and how near to it a point is.
    const right = norm([way[1], -way[0], 0]);
    const up: V3 = [way[1] * right[2] - way[2] * right[1], way[2] * right[0] - way[0] * right[2], way[0] * right[1] - way[1] * right[0]];
    for (let i = 0; i < n; i += 1) {
      const [x, y, z] = [((position[3 * i] ?? 0) - middle[0]) * scale, ((position[3 * i + 1] ?? 0) - middle[1]) * scale, ((position[3 * i + 2] ?? 0) - middle[2]) * scale];
      u[i] = x * right[0] + y * right[1] + z * right[2] + size / 2;
      v[i] = x * up[0] + y * up[1] + z * up[2] + size / 2;
      w[i] = x * way[0] + y * way[1] + z * way[2];
    }
    raster(u, v, w, index, size, depth);
    for (let i = 0; i < n; i += 1) {
      const facing = (normal[3 * i] ?? 0) * way[0] + (normal[3 * i + 1] ?? 0) * way[1] + (normal[3 * i + 2] ?? 0) * way[2];
      if (facing <= 0) continue;
      weight[i] = (weight[i] ?? 0) + 1;
      const over = (depth[Math.round(v[i] ?? 0) * size + Math.round(u[i] ?? 0)] ?? -Infinity) - (w[i] ?? 0) - 1.2 - 0.8 / Math.max(0.12, facing);
      if (over <= 0) share[i] = (share[i] ?? 0) + 1;
    }
  }
  let lit = share.map((s, i) => s / Math.max(1, weight[i] ?? 0));
  // The shadows' edges run between the places reckoned: each takes half its light from those beside it, twice over.
  for (let pass = 0; pass < 2; pass += 1) {
    const [sum, beside] = [new Float32Array(n), new Float32Array(n)];
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] ?? 0, index[t + 1] ?? 0, index[t + 2] ?? 0];
      for (const [i, j, k] of [[a, b, c], [b, c, a], [c, a, b]] as const) {
        sum[i] = (sum[i] ?? 0) + (lit[j] ?? 0) + (lit[k] ?? 0);
        beside[i] = (beside[i] ?? 0) + 2;
      }
    }
    lit = lit.map((own, i) => 0.5 * own + (0.5 * (sum[i] ?? 0)) / Math.max(1, beside[i] ?? 0));
  }
  return lit;
}
