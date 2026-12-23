/**
 * Marble drapery: folds as a relief on whatever a cloth covers. Folds have round backs and narrow, deep valleys, run down from where the cloth is held, and part and
 * join on the way, as Roman carvers cut them. Each function here is a displacement of a mass (../sculpture/field.ts `Disp`). Worker-safe.
 */
import type { Disp, Field, MassOptions } from '../sculpture/field.js';
import { basisFrom, clamp, lerp, mad, mix, noise, smooth, sub } from '../sculpture/vec.js';
import type { M3, V3 } from '../sculpture/vec.js';

/** A fold's section: near 0 in the valley, 1 on its back. The valley is round enough to be cut at the figure's grain. */
export const fold = (u: number): number => Math.pow((Math.cos(u) ** 2 + 0.07) / 1.07, 0.38);

/**
 * Folds that fall round an upright axis through (x, z): `count` of them in a full turn, `high` proud at `low` and `head` as much at `top`. Their spacing is
 * uneven, and some fork on the way down.
 */
export function falling({ x, z, count, high, low, top, head = 0.45, sway = 0.5, seed = 0 }: {
  x: number; z: number; count: number; high: number; low: number; top: number; head?: number; sway?: number; seed?: number;
}): Disp {
  return (px, py, pz) => {
    const t = Math.min(1, Math.max(0, (py - low) / (top - low)));
    const a = Math.atan2(px - x, pz - z);
    const u = a * count / 2 + 1.25 * noise(a * 1.9 + seed, 0.5, seed) + sway * noise(a * 2.6 + seed, py * 2.2, 7.1 + seed) * (1.4 - t);
    const wide = fold(u);
    const small = fold(2.03 * u + 0.8 + 1.1 * t) * mix(0.42, 0.2, t);
    return high * mix(1, head, t) * (0.86 * wide + small - 0.72) * (0.75 + 0.35 * noise(a * 3.1, py * 1.7, 3 + seed));
  };
}

/** A line through `points` that a cloth follows: how far along it a place lies, and the angle round it, 0 to the front. */
function guide(points: readonly V3[], radii: readonly (readonly [number, number])[], front: V3): { readonly frames: readonly M3[]; readonly length: number; readonly at: (x: number, y: number, z: number) => readonly [s: number, u: number] } {
  const frames: M3[] = [], starts: number[] = [0];
  for (let i = 1; i < points.length; i += 1) {
    const d = sub(points[i] ?? front, points[i - 1] ?? front);
    frames.push(basisFrom(d, frames.length === 0 ? front : (frames[frames.length - 1]?.[2] ?? front)));
    starts.push((starts[i - 1] ?? 0) + Math.hypot(...d));
  }
  const at = (x: number, y: number, z: number): readonly [number, number] => {
    let best = Infinity, s = 0, side = 0, fore = 1;
    for (let i = 0; i < frames.length; i += 1) {
      const m = frames[i], o = points[i];
      if (!m || !o) continue;
      const px = x - o[0], py = y - o[1], pz = z - o[2];
      const l = (starts[i + 1] ?? 0) - (starts[i] ?? 0);
      const t = clamp(m[1][0] * px + m[1][1] * py + m[1][2] * pz, 0, l);
      const dx = px - m[1][0] * t, dy = py - m[1][1] * t, dz = pz - m[1][2] * t;
      const d = dx * dx + dy * dy + dz * dz;
      // Outside a bend both its stretches are nearest at the corner they share: the first keeps the place, or the last digit would choose, point by point.
      if (d > best - 1e-10) continue;
      best = d;
      s = (starts[i] ?? 0) + t;
      const [w, h] = radii[i] ?? [1, 1];
      side = (m[0][0] * dx + m[0][1] * dy + m[0][2] * dz) / w;
      fore = (m[2][0] * dx + m[2][1] * dy + m[2][2] * dz) / h;
    }
    return [s, Math.atan2(side, fore)];
  };
  return { frames, length: starts[starts.length - 1] ?? 0, at };
}

/** A roll of cloth through `points`: thick folds that wind slowly round it and run on through its bends. */
export function roll(f: Field, points: readonly V3[], radii: readonly (readonly [number, number])[], o: MassOptions & { readonly front: V3; readonly folds?: number; readonly high?: number; readonly wind?: number; readonly seed?: number }): void {
  const { front, folds = 7, high = 0.007, wind = 5, seed = 0, ...rest } = o;
  const { frames, length, at } = guide(points, radii, front);
  const disp: Disp = (x, y, z) => {
    const [s, u] = at(x, y, z);
    const v = u * folds / 2 + wind * s + 1.3 * noise(u * 1.4 + seed, s * 6, seed) + 0.5 * noise(u * 3, s * 15, seed + 4);
    return high * smooth(0, 0.035, Math.min(s, length - s) + 0.012) * (0.85 * fold(v) + 0.32 * fold(2.1 * v + 1) - 0.62);
  };
  for (let i = 0; i < frames.length; i += 1) {
    const a = points[i], b = points[i + 1], m = frames[i];
    if (!a || !b || !m) continue;
    const ra = radii[i] ?? [0.03, 0.03];
    f.cone(a, b, ra, radii[i + 1] ?? ra, m, { k: 0.02, disp, reach: high * 1.4, ...rest });
  }
}

/**
 * Cloth that hangs free from the line `a` to `b`: a slab `thick` through whose folds spread from the line, `count` of them, deeper to the hem, which steps up and
 * down with them in the zigzag Roman carvers loved. `drop` is its length at `a` and at `b`, `lean` the way it falls.
 */
export function sheet(f: Field, a: V3, b: V3, drop: readonly [number, number], o: MassOptions & {
  readonly front: V3; readonly count?: number; readonly high?: number; readonly thick?: number; readonly hem?: number; readonly seed?: number; readonly lean?: V3;
}): void {
  const { front, count = 4, high = 0.014, thick = 0.014, hem = 0.05, seed = 0, lean = [0, -1, 0], ...rest } = o;
  const l = Math.max(...drop) + hem, w = Math.hypot(...sub(b, a)) / 2;
  const m = basisFrom([-lean[0], -lean[1], -lean[2]], front);
  const c = mad(lerp(a, b, 0.5), lean, l / 2 - 0.01);
  const sign = m[0][0] * (b[0] - a[0]) + m[0][1] * (b[1] - a[1]) + m[0][2] * (b[2] - a[2]) < 0 ? -1 : 1;
  const disp: Disp = (x, y, z) => {
    const p: V3 = [x - c[0], y - c[1], z - c[2]];
    const side = sign * (m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2]) / w;
    const v = l / 2 - (m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2]);
    const t = clamp(v / l, 0, 1);
    // Gathered at the line, wide at the hem.
    const wide = 0.72 + 0.28 * Math.sqrt(t) + 0.05 * noise(v * 4, seed, side > 0 ? 3 : 8);
    const u = side / wide;
    const phase = (Math.PI * count * (u + 1)) / 2 + 1.1 * noise(u * 1.5 + seed, v * 2.1, seed) + 0.5 * noise(u * 3.1, v * 5, seed + 9) + 0.25;
    const ridge = fold(phase);
    const end = mix(drop[0], drop[1], clamp((u + 1) / 2, 0, 1)) + hem * (ridge * 1.5 - 0.6) + 0.008 * noise(u * 7, seed, 1);
    return high * (ridge - 0.45) * (0.55 + 0.75 * t) + 0.25 * high * fold(2.3 * phase + 0.6) - Math.max(0, v - end) * 1.4 - Math.max(0, Math.abs(u) - 1) * w * 1.3 - 0.012 * smooth(0.05, 0, v);
  };
  f.box(c, [w, l / 2, thick], m, thick * 0.8, { k: 0.012, ...rest, disp, reach: high + 0.03 });
}

/** A garment's rings: the height, half width and half depth of each, and the place of its middle. */
export type Ring = readonly [y: number, side: number, depth: number, x: number, z: number];

/** What a garment does to the shape under it: folds about an upright axis through (x, z), and a hem at the height `hem`, stepped by them. */
export function garment({ x, z, count, high, hem, top, seed = 0, zigzag = 0.012, sway }: { x: number; z: number; count: number; high: number; hem: number; top: number; seed?: number; zigzag?: number; sway?: number }): Disp {
  const folds = falling({ x, z, count, high, low: hem, top, seed, ...(sway === undefined ? {} : { sway }) });
  return (px, py, pz) => {
    const d = folds(px, py, pz);
    return d - 1.4 * Math.max(0, hem - (zigzag * d) / high - py);
  };
}

/** A narrow garment that stands by itself, through `rings` from the top down. */
export function gown(f: Field, rings: readonly Ring[], o: MassOptions & { readonly count: number; readonly high: number; readonly seed?: number }): void {
  const { count, high, seed = 0, ...rest } = o;
  const first = rings[0] ?? [1, 0, 0, 0, 0], last = rings[rings.length - 1] ?? first;
  const disp = garment({ x: (first[3] + last[3]) / 2, z: (first[4] + last[4]) / 2, count, high, hem: last[0], top: first[0], seed, zigzag: 0 });
  for (let i = 1; i < rings.length; i += 1) {
    const a = rings[i - 1] ?? first, b = rings[i] ?? last;
    const p: V3 = [a[3], a[0], a[4]], q: V3 = [b[3], b[0], b[4]];
    f.cone(p, q, [a[1], a[2]], [b[1], b[2]], basisFrom(sub(q, p), [0, 0, 1]), { k: 0.012, ...rest, disp, reach: 0.04 });
  }
}

/**
 * Clothes a figure: every mass of `nude` that `keep` takes, by the middle of its bounding ball, is grown by `thick`, falls straight down to the hem, and is folded and
 * hemmed by `disp`. So the cloth lies on a bent knee and hangs free beside it.
 */
export function clothe(f: Field, nude: Field, disp: Disp, { thick = 0.014, hem, keep, falls = true, k = 0.03 }: { thick?: number; hem: number; keep: (c: V3, r: number) => boolean; falls?: boolean; k?: number }): void {
  // Every mass at a place asks for the same folds: work them out once.
  let x0 = NaN, y0 = NaN, z0 = NaN, last = 0;
  const once: Disp = (x, y, z) => {
    if (x !== x0 || y !== y0 || z !== z0) { x0 = x; y0 = y; z0 = z; last = disp(x, y, z); }
    return last;
  };
  nude.drape(f, thick, k, hem - 0.02, falls, keep, { disp: once, reach: 0.05 });
}

/** Bark: long lumps and slits up a stump, with a knot or two. */
export const bark = (seed = 0): Disp => (x, y, z) => 0.012 * noise(x * 17 + seed, y * 5, z * 17) + 0.005 * noise(x * 47, y * 13 + seed, z * 47) - 0.004 * Math.max(0, noise(x * 60, y * 7, z * 60 + seed));
