/** Gives a pared skin its normals: a corner is parted from its neighbour's where two triangles meet more sharply than a curved thing's do. */
import type { Skin } from './solid.js';

export interface Cornered { readonly position: number[]; readonly normal: number[]; readonly index: number[] }

const CREASE = Math.cos((62 * Math.PI) / 180);

/** `smooth` for a living thing, which has no sharp edges to keep. */
export function cornered({ position, index }: Skin, smooth = false): Cornered {
  const g = (v: number, k: number): number => position[3 * v + k] ?? 0, count = index.length / 3, N: [number, number, number][] = [], area: number[] = [], at = new Map<number, number[]>();
  for (let t = 0; t < count; t += 1) {
    const [a = 0, b = 0, c = 0] = index.slice(3 * t, 3 * t + 3), ux = g(b, 0) - g(a, 0), uy = g(b, 1) - g(a, 1), uz = g(b, 2) - g(a, 2), vx = g(c, 0) - g(a, 0), vy = g(c, 1) - g(a, 1), vz = g(c, 2) - g(a, 2), n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const, l = Math.hypot(...n) || 1;
    N.push([n[0] / l, n[1] / l, n[2] / l]); area.push(l);
    for (const v of [a, b, c]) at.set(v, [...(at.get(v) ?? []), t]);
  }
  const out: Cornered = { position: [], normal: [], index: [] }, made = new Map<string, number>();
  for (let t = 0; t < count; t += 1) for (let k = 0; k < 3; k += 1) {
    const v = index[3 * t + k] ?? 0, mine = N[t] ?? [0, 1, 0], sum = [0, 0, 0];
    for (const f of at.get(v) ?? []) { const n = N[f] ?? [0, 0, 0]; if (n[0] * mine[0] + n[1] * mine[1] + n[2] * mine[2] >= (smooth ? -0.2 : CREASE)) for (let i = 0; i < 3; i += 1) sum[i] = (sum[i] ?? 0) + (n[i] ?? 0) * (area[f] ?? 0); }
    const l = Math.hypot(...sum) || 1, n = sum.map((x) => x / l), key = `${String(v)}:${n.map((x) => x.toFixed(2)).join()}`;
    let i = made.get(key);
    if (i === undefined) { i = out.position.length / 3; made.set(key, i); out.position.push(g(v, 0), g(v, 1), g(v, 2)); out.normal.push(...n); }
    out.index.push(i);
  }
  return out;
}
