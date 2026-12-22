/** Interpolate a narrow repair line on the actual triangle edges. The three
 * cuts give the join a soft shoulder on each side. Each adjacent triangle
 * reuses its neighbour's vertices exactly, even on the oblique neck repair. */
import { bell } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';

export function neckStart(x: number, z: number): number {
  const v = x - 4;
  return 1555 - .198 * (z - 71) - 7.2 * bell((v - 13) / 7.7)
    + 3 * Math.sin(.076 * v) + 2.3 * noise(x / 12, z / 15);
}

export function neckEnd(x: number, z: number): number {
  return 1673 - .65 * (z - 12) - .135 * (x + 7) + 1.3 * noise(x / 11, z / 16);
}

export function armStart(x: number, z: number): number {
  return 1342 - .099 * (x + 220) - .081 * (z + 18) + 1.25 * noise(x / 9, z / 11);
}

export function elbow(x: number, y: number, z: number): number {
  return .56 * (x + 216) - .42 * (y - 1189) + .73 * (z - 62)
    + 1.8 * noise(y / 14, z / 21);
}

function field(x: number, y: number, z: number): number {
  if (y >= 1460) return Math.max(neckStart(x, z) - y, y - neckEnd(x, z));
  if (x < -107 && y > 1050) {
    return Math.max(elbow(x, y, z), y - armStart(x, z), x + 135, 1091 - y);
  }
  if (y > 475 && y < 591 && z > 104 && x < -34) {
    const u = x + 92, v = y - 532 + .18 * u;
    return Math.hypot(u * .89, v * 1.28) - 14 + 1.92 * noise(x / 9, y / 8);
  }
  if (y > 210 && y < 351 && z > -16 && x > -42) {
    const u = x - 24, v = y - 285;
    return Math.hypot(u + .11 * v, v * .72) - 12 + 1.1 * noise(x / 12, y / 7);
  }
  return 112;
}

function stain(x: number, y: number): number {
  if (y > 1470) return .46;
  if (y > 920) return .24 * smooth(-146, -181, x);
  if (y > 390) return .45;
  return .14;
}

const half = 1.3125;
const cuts = [-half, 0, half];

export function joins(o: Out): void {
  if (o.far) return;
  const vertices = o.vertexCount, ends = o.idx.length;
  const d = new Float32Array(vertices);
  const value = (a: number[], i: number, j: number): number => a[3 * i + j] ?? 0;
  for (let i = 0; i < vertices; i++) {
    const x = value(o.pos, i, 0), y = value(o.pos, i, 1), z = value(o.pos, i, 2);
    let h = field(x, y, z);
    for (const cut of cuts) if (Math.abs(h - cut) < .047) h = cut;
    d[i] = h;
    if (Math.abs(h) < half) o.shade[i] = 1 - (1 - Math.abs(h) / half) * stain(x, y);
  }
  const cache = new Map<number, number>();
  const edge = (i: number, j: number, level: number): number => {
    const a = Math.min(i, j), b = Math.max(i, j);
    const k = (a * vertices + b) * 3 + Math.round(level / half) + 1;
    const found = cache.get(k);
    if (found !== undefined) return found;
    const a0 = d[a] ?? 0, f = (level - a0) / ((d[b] ?? 0) - a0);
    const at = (p: number[], u: number): number => mix(value(p, a, u), value(p, b, u), f);
    const x = at(o.pos, 0), y = at(o.pos, 1), z = at(o.pos, 2);
    const index = o.vertex(x, y, z, at(o.nor, 0), at(o.nor, 1), at(o.nor, 2), level ? 1 : 1 - stain(x, y));
    cache.set(k, index);
    return index;
  };
  const levels = [-Infinity, ...cuts, Infinity];
  for (let k = 0; k < ends; k += 3) {
    const a = o.idx[k] ?? 0, b = o.idx[k + 1] ?? 0, c = o.idx[k + 2] ?? 0;
    const x = d[a] ?? 0, y = d[b] ?? 0, z = d[c] ?? 0;
    const lo = Math.min(x, y, z), hi = Math.max(x, y, z);
    if (hi <= -half || lo >= half || !cuts.some(v => lo < v && v < hi)) continue;
    let first = true;
    for (let r = 0; r < levels.length - 1; r++) {
      const u = levels[r] ?? 0, v = levels[r + 1] ?? 0;
      if (lo >= v || hi <= u) continue;
      const ring: number[] = [];
      const append = (i: number, j: number, p: number, q: number): void => {
        if (p >= u && p <= v) ring.push(i);
        const min = Math.min(p, q), max = Math.max(p, q);
        const cut = (h: number): void => { if (min < h && h < max) ring.push(edge(i, j, h)); };
        cut(q > p ? u : v);
        cut(q > p ? v : u);
      };
      append(a, b, x, y); append(b, c, y, z); append(c, a, z, x);
      for (let j = 2; j < ring.length; j++) {
        const x = ring[0] ?? 0, y = ring[j - 1] ?? 0, z = ring[j] ?? 0;
        if (first) {
          o.idx[k] = x;
          o.idx[k + 1] = y;
          o.idx[k + 2] = z;
          first = false;
        } else o.tri(x, y, z);
      }
    }
  }
}
