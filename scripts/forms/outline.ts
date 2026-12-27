/**
 * How alike two works look from across a room: their outlines from in front, from the side and from above, and how far back their surfaces lie, each work
 * stretched to one box. `medoids` picks the works whose far shapes stand for all.
 */
import type { FormShape } from '../../src/build/forms.js';
import type { Size } from '../../src/model/galleries/forms/work.js';

/** Which way a view looks: across, up and toward the eye, each an axis (0 x, 1 y, 2 z) and its sense. */
export interface View { readonly across: readonly [0 | 1 | 2, 1 | -1]; readonly up: readonly [0 | 1 | 2, 1 | -1]; readonly near: readonly [0 | 1 | 2, 1 | -1] }
export const VIEWS = {
  front: { across: [0, 1], up: [1, 1], near: [2, 1] }, back: { across: [0, -1], up: [1, 1], near: [2, -1] }, right: { across: [2, -1], up: [1, 1], near: [0, 1] }, left: { across: [2, 1], up: [1, 1], near: [0, -1] }, top: { across: [0, 1], up: [2, -1], near: [1, 1] },
} as const satisfies Record<string, View>;

/** One view's picture: for each cell which triangle shows, how far it lies back (0 to 1), and the share of its second and third corner there. */
export interface Seen { readonly side: number; readonly face: Int32Array; readonly deep: Float32Array; readonly u: Float32Array; readonly v: Float32Array }

/** The form `position` in metres on the middle of its foot, seen in its own box by cells of `side` a side. */
export function seen({ position, index }: { readonly position: ArrayLike<number>; readonly index: ArrayLike<number> }, { w, h, d }: Size, view: View, side: number): Seen {
  const count = position.length / 3, scale = [1 / w, 1 / h, 1 / d], shift = [0.5, 0, 0.5], P = new Float32Array(3 * count), axis = [view.across, view.up, view.near] as const;
  for (let i = 0; i < count; i += 1) axis.forEach(([k, s], o) => { const x = (position[3 * i + k] ?? 0) * (scale[k] ?? 1) + (shift[k] ?? 0); P[3 * i + o] = (s > 0 ? x : 1 - x) * (o < 2 ? side : 1); });
  const face = new Int32Array(side * side).fill(-1), deep = new Float32Array(side * side).fill(-1e9), U = new Float32Array(side * side), V = new Float32Array(side * side);
  const put = (cell: number, z: number, f: number, u: number, v: number): void => { if (z > (deep[cell] ?? 0)) { deep[cell] = z; face[cell] = f; U[cell] = u; V[cell] = v; } };
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * (index[t] ?? 0), b = 3 * (index[t + 1] ?? 0), c = 3 * (index[t + 2] ?? 0), ax = P[a] ?? 0, ay = P[a + 1] ?? 0, az = P[a + 2] ?? 0, bx = (P[b] ?? 0) - ax, by = (P[b + 1] ?? 0) - ay, bz = (P[b + 2] ?? 0) - az, cx = (P[c] ?? 0) - ax, cy = (P[c + 1] ?? 0) - ay, cz = (P[c + 2] ?? 0) - az, det = bx * cy - by * cx;
    const x0 = Math.max(0, Math.floor(ax + Math.min(0, bx, cx))), x1 = Math.min(side - 1, Math.floor(ax + Math.max(0, bx, cx))), y0 = Math.max(0, Math.floor(ay + Math.min(0, by, cy))), y1 = Math.min(side - 1, Math.floor(ay + Math.max(0, by, cy)));
    if (Math.abs(det) > 1e-9) for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * cy - py * cx) / det, v = (bx * py - by * px) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) put(x + side * y, az + u * bz + v * cz, t / 3, u, v);
    }
    // What is thinner than a cell still marks the cells its corners lie in.
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0.5, 0.5], [0.5, 0], [0, 0.5]] as const) { const x = Math.floor(ax + u * bx + v * cx), y = Math.floor(ay + u * by + v * cy); if (x >= 0 && y >= 0 && x < side && y < side) { const cell = x + side * y; if ((face[cell] ?? -1) < 0) put(cell, az + u * bz + v * cz - 1, t / 3, u, v); } }
  }
  for (let i = 0; i < deep.length; i += 1) if ((face[i] ?? -1) >= 0 && (deep[i] ?? 0) < -0.02) deep[i] = (deep[i] ?? 0) + 1;
  return { side, face, deep, u: U, v: V };
}

const SIDE = 40, SEEN = ['front', 'right', 'top'] as const;
/** What is compared: three outlines, a bit a cell, and the depths of the front and of the top on a coarser grid. */
export interface Outline { readonly bits: Uint32Array; readonly deep: Uint8Array; /** The share each view has in what one sees of the work. */ readonly share: readonly [number, number, number] }

const WORDS = Math.ceil((SIDE * SIDE) / 32), COARSE = SIDE / 4;
export function outlineOf(form: Pick<FormShape, 'position' | 'index'>, size: Size): Outline {
  const bits = new Uint32Array(3 * WORDS), deep = new Uint8Array(2 * COARSE * COARSE);
  SEEN.forEach((name, k) => {
    const s = seen(form, size, VIEWS[name], SIDE);
    for (let i = 0; i < SIDE * SIDE; i += 1) if ((s.face[i] ?? -1) >= 0) { const w = k * WORDS + (i >> 5); bits[w] = (bits[w] ?? 0) | (1 << (i & 31)); }
    const half = k === 0 ? 0 : k === 2 ? COARSE * COARSE : -1;
    if (half >= 0) for (let y = 0; y < COARSE; y += 1) for (let x = 0; x < COARSE; x += 1) { let sum = 0, m = 0; for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) { const c = 4 * x + i + SIDE * (4 * y + j); if ((s.face[c] ?? -1) >= 0) { sum += Math.max(0, Math.min(1, s.deep[c] ?? 0)); m += 1; } } deep[half + x + COARSE * y] = m ? Math.round(1 + (254 * sum) / m) : 0; }
  });
  const { w, h, d } = size, all = w * h + 0.6 * d * h + 0.3 * w * d;
  return { bits, deep, share: [(w * h) / all, (0.6 * d * h) / all, (0.3 * w * d) / all] };
}

/** A head is not to take a jar's shape, though their outlines be alike. */
export const STRANGE = 0.14;

const ones = (v: number): number => { let x = v - ((v >>> 1) & 0x55555555); x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
/** The words of a view's bits that hold its upper quarter, where a living thing has its head. */
const HEAD = Math.ceil((0.76 * SIDE * SIDE) / 32);
/** How unlike `b` is to `a` for one who sees `a`: 0 the same, 1 nothing in common. `head` is how much the upper quarter of a front or a side counts. */
export function unlike(a: Outline, b: Outline, head = 1): number {
  let sum = 0;
  for (let k = 0; k < 3; k += 1) {
    let off = 0, on = 0;
    for (let i = k * WORDS; i < (k + 1) * WORDS; i += 1) { const x = a.bits[i] ?? 0, y = b.bits[i] ?? 0, s = k < 2 && i - k * WORDS >= HEAD ? head : 1; off += s * ones(x ^ y); on += s * ones(x | y); }
    sum += (a.share[k] ?? 0) * (off / Math.max(1, on));
  }
  let gap = 0, m = 0;
  for (let i = 0; i < a.deep.length; i += 1) { const x = a.deep[i] ?? 0, y = b.deep[i] ?? 0; if (x && y) { const s = i < COARSE * COARSE ? 1 : 0.5; gap += (s * Math.abs(x - y)) / 255; m += s; } }
  return 0.75 * sum + 0.5 * (gap / Math.max(1, m));
}

/** One knows a living thing by its head. */
export const heedOf = (family: string | undefined): number => (family === 'being' ? 4 : 1);

/** Picks `k` of the works, each `weight` heavy, so that the sum of each work's unlikeness to its nearest pick is small; one of another `family` counts as less like.
 * Returns the picks, and for each work its pick's place among them. */
export function medoids(outlines: readonly Outline[], weight: readonly number[], family: readonly string[], k: number): { readonly picks: number[]; readonly of: number[] } {
  const n = outlines.length, far = new Float32Array(n * n);
  // Each candidate gets one contiguous run of distances, measured with the family of the work it would replace.
  outlines.forEach((b, j) => { outlines.forEach((a, i) => { far[j * n + i] = i === j ? 0 : (weight[i] ?? 1) * (unlike(a, b, heedOf(family[i])) + (family[i] === family[j] ? 0 : STRANGE)); }); });
  const best = Float32Array.from(weight, (w) => 1.2 * w), picks: number[] = [], gains = new Float64Array(n).fill(Infinity);
  while (picks.length < Math.min(k, n)) {
    let pick = 0, gain = -1;
    for (let c = 0; c < n; c += 1) {
      // The previous gain is an upper bound as best only decreases.
      if ((gains[c] ?? 0) <= gain) continue;
      const start = c * n;
      let g = 0;
      for (let i = 0; i < n; i += 1) { const b = best[i] ?? 0, f = far[start + i] ?? 0; if (f < b) g += b - f; }
      gains[c] = g;
      if (g > gain) { gain = g; pick = c; }
    }
    picks.push(pick);
    for (let i = 0; i < n; i += 1) best[i] = Math.min(best[i] ?? 0, far[pick * n + i] ?? 0);
  }
  let of: number[] = [];
  for (let round = 0; round < 12; round += 1) {
    of = outlines.map((_, i) => { let b = 0; picks.forEach((p, j) => { if ((far[p * n + i] ?? 0) < (far[(picks[b] ?? 0) * n + i] ?? 0)) b = j; }); return b; });
    const before = picks.join();
    picks.forEach((p, j) => {
      const mine = of.flatMap((o, i) => (o === j ? [i] : []));
      let least = Infinity, pick = p;
      for (const c of mine) { let s = 0; for (const i of mine) s += far[c * n + i] ?? 0; if (s < least - 1e-6) { least = s; pick = c; } }
      picks[j] = pick;
    });
    if (picks.join() === before) break;
  }
  return { picks, of };
}
