/**
 * The colours of the far shapes. Each work's near form and its far shape are looked at from the same five sides; what the near form shows at a pixel is
 * laid on the corners of the far shape's triangle there. For all works of one shape, two tones a corner (how dark it lies, its share of a second colour)
 * and two colours a work are then found that together come nearest to what was seen.
 */
import type { FormShape } from '../../src/build/forms.js';
import type { Size } from '../../src/model/galleries/forms/work.js';
import type { Cornered } from './corners.js';
import { seen, VIEWS } from './outline.js';

type RGB = readonly [number, number, number];
/** What one work shows at each corner of its far shape, linear light, and how much of it was seen. */
export interface Shown { readonly colour: Float64Array; readonly seen: Float64Array; readonly rough: number; readonly metal: number }

const SIDE = 44, SIDES = [['front', 1], ['right', 0.7], ['left', 0.7], ['top', 0.5], ['back', 0.35]] as const;

/** `far` stands in its unit box, `near` in metres at `size`. */
export function shownOn(far: Cornered, near: FormShape, size: Size): Shown {
  const n = far.position.length / 3, colour = new Float64Array(3 * n), sum = new Float64Array(n), whole: Size = { w: 1, h: 1, d: 1 };
  let rough = 0, metal = 0, all = 0;
  for (const [name, share] of SIDES) {
    const a = seen(near, size, VIEWS[name], SIDE), b = seen(far, whole, VIEWS[name], SIDE);
    for (let c = 0; c < SIDE * SIDE; c += 1) {
      const f = a.face[c] ?? -1, g = b.face[c] ?? -1;
      if (f < 0) continue;
      const u = a.u[c] ?? 0, v = a.v[c] ?? 0, corners = [near.index[3 * f] ?? 0, near.index[3 * f + 1] ?? 0, near.index[3 * f + 2] ?? 0], part = [1 - u - v, u, v], at = (list: ArrayLike<number>, width: number, k: number): number => corners.reduce((s, i, q) => s + (part[q] ?? 0) * (list[width * i + k] ?? 0), 0) / 255;
      rough += share * at(near.finish, 2, 0); metal += share * at(near.finish, 2, 1); all += share;
      if (g < 0) continue;
      const rgb = [0, 1, 2].map((k) => at(near.colour, 3, k) ** 2), U = b.u[c] ?? 0, V = b.v[c] ?? 0, mine = [1 - U - V, U, V];
      for (let q = 0; q < 3; q += 1) { const i = far.index[3 * g + q] ?? 0, w = share * Math.max(0, mine[q] ?? 0); sum[i] = (sum[i] ?? 0) + w; for (let k = 0; k < 3; k += 1) colour[3 * i + k] = (colour[3 * i + k] ?? 0) + w * (rgb[k] ?? 0); }
    }
  }
  const mean = [0, 1, 2].map((k) => { let s = 0, m = 0; for (let i = 0; i < n; i += 1) { s += colour[3 * i + k] ?? 0; m += sum[i] ?? 0; } return s / Math.max(1e-9, m); });
  // A corner no side shows takes the mean, and weighs nothing.
  for (let i = 0; i < n; i += 1) for (let k = 0; k < 3; k += 1) colour[3 * i + k] = (sum[i] ?? 0) > 0.05 ? (colour[3 * i + k] ?? 0) / (sum[i] ?? 1) : (mean[k] ?? 0);
  return { colour, seen: sum, rough: rough / Math.max(1e-9, all), metal: metal / Math.max(1e-9, all) };
}

export interface Toned { readonly dark: number[]; readonly second: number[]; readonly works: readonly { readonly first: RGB; readonly second: RGB }[] }

/** The tones of a far shape's corners and the two colours of each of its works. */
export function tonesOf(works: readonly Shown[]): Toned {
  const n = (works[0]?.seen.length ?? 0), rows: { c: Float64Array; s: Float64Array }[] = [];
  for (const w of works) { const mean = w.colour.reduce((a, b) => a + b, 0) / Math.max(1, w.colour.length); for (let k = 0; k < 3; k += 1) rows.push({ c: Float64Array.from({ length: n }, (_, i) => (w.colour[3 * i + k] ?? 0) / Math.max(1e-4, mean)), s: Float64Array.from(w.seen, (v) => Math.sqrt(v) + 0.02) }); }
  // First one tone alone: how light each corner lies.
  let a = new Float64Array(n).fill(1);
  for (let round = 0; round < 6; round += 1) {
    const m = rows.map(({ c, s }) => { let x = 0, y = 0; for (let i = 0; i < n; i += 1) { x += (s[i] ?? 0) * (c[i] ?? 0) * (a[i] ?? 0); y += (s[i] ?? 0) * (a[i] ?? 0) ** 2; } return x / Math.max(1e-9, y); });
    a = Float64Array.from({ length: n }, (_, i) => { let x = 0, y = 0; rows.forEach(({ c, s }, r) => { x += (s[i] ?? 0) * (c[i] ?? 0) * (m[r] ?? 0); y += (s[i] ?? 0) * (m[r] ?? 0) ** 2; }); return x / Math.max(1e-9, y); });
  }
  const m = rows.map(({ c, s }) => { let x = 0, y = 0; for (let i = 0; i < n; i += 1) { x += (s[i] ?? 0) * (c[i] ?? 0) * (a[i] ?? 0); y += (s[i] ?? 0) * (a[i] ?? 0) ** 2; } return x / Math.max(1e-9, y); });
  // What that leaves points to the corners that go together: they begin the second tone.
  let v = Float64Array.from({ length: n }, (_, i) => ((i * 7919) % 13) - 6);
  for (let round = 0; round < 30; round += 1) {
    const next = new Float64Array(n);
    rows.forEach(({ c, s }, r) => { let x = 0; for (let i = 0; i < n; i += 1) x += (s[i] ?? 0) * ((c[i] ?? 0) - (m[r] ?? 0) * (a[i] ?? 0)) * (v[i] ?? 0); for (let i = 0; i < n; i += 1) next[i] = (next[i] ?? 0) + x * (s[i] ?? 0) * ((c[i] ?? 0) - (m[r] ?? 0) * (a[i] ?? 0)); });
    const l = Math.hypot(...next) || 1; v = next.map((x) => x / l);
  }
  const top = Math.max(1e-9, ...v), low = Math.max(1e-9, ...v.map((x) => -x)), way = v.filter((x) => x > 0.3 * top).length <= v.filter((x) => -x > 0.3 * low).length ? 1 / top : -1 / low;
  let p = a.map((x, i) => Math.max(0.02, x * (1 - 0.8 * Math.max(0, Math.min(1, (v[i] ?? 0) * way))))), q = a.map((x, i) => Math.max(0.02, x * 0.9 * Math.max(0, Math.min(1, (v[i] ?? 0) * way)))), P = rows.map((_, r) => m[r] ?? 1), Q = rows.map((_, r) => m[r] ?? 1);
  // Lee and Seung's steps keep all four at nought or more while they close in on what was seen.
  for (let round = 0; round < 160; round += 1) {
    const fit = (r: number, i: number): number => (P[r] ?? 0) * (p[i] ?? 0) + (Q[r] ?? 0) * (q[i] ?? 0);
    const upP = P.map((x, r) => { const { c, s } = rows[r] ?? { c: a, s: a }; let u = 0, d = 1e-12; for (let i = 0; i < n; i += 1) { u += (s[i] ?? 0) * (c[i] ?? 0) * (p[i] ?? 0); d += (s[i] ?? 0) * fit(r, i) * (p[i] ?? 0); } return (x * u) / d; });
    const upQ = Q.map((x, r) => { const { c, s } = rows[r] ?? { c: a, s: a }; let u = 0, d = 1e-12; for (let i = 0; i < n; i += 1) { u += (s[i] ?? 0) * (c[i] ?? 0) * (q[i] ?? 0); d += (s[i] ?? 0) * fit(r, i) * (q[i] ?? 0); } return (x * u) / d; });
    P = upP; Q = upQ;
    const up = new Float64Array(n), dp = new Float64Array(n).fill(1e-12), uq = new Float64Array(n), dq = new Float64Array(n).fill(1e-12);
    rows.forEach(({ c, s }, r) => { for (let i = 0; i < n; i += 1) { const w = s[i] ?? 0, x = w * (c[i] ?? 0), y = w * fit(r, i); up[i] = (up[i] ?? 0) + x * (P[r] ?? 0); dp[i] = (dp[i] ?? 0) + y * (P[r] ?? 0); uq[i] = (uq[i] ?? 0) + x * (Q[r] ?? 0); dq[i] = (dq[i] ?? 0) + y * (Q[r] ?? 0); } });
    p = p.map((x, i) => (x * (up[i] ?? 0)) / (dp[i] ?? 1)); q = q.map((x, i) => (x * (uq[i] ?? 0)) / (dq[i] ?? 1));
  }
  // The second tone is given the first's strength, so that a corner's two add up to its light.
  const meanOf = (x: ArrayLike<number>): number => Array.from(x).reduce((s, y) => s + y, 0) / Math.max(1, x.length), even = meanOf(Q) / Math.max(1e-9, meanOf(P));
  q = q.map((x) => x * even);
  const light = p.map((x, i) => x + (q[i] ?? 0)), most = Math.max(...light), dark = [...light].map((x) => 1 - x / most), second = [...light].map((x, i) => (x > 1e-9 ? (q[i] ?? 0) / x : 0));
  return {
    dark, second,
    works: works.map((w) => {
      const one: number[] = [], two: number[] = [];
      for (let k = 0; k < 3; k += 1) {
        let pp = 1e-9, qq = 1e-9, pq = 0, cp = 0, cq = 0, plain = 0, weight = 1e-9;
        for (let i = 0; i < n; i += 1) { const s = w.seen[i] ?? 0, l = 1 - (dark[i] ?? 0), x = l * (1 - (second[i] ?? 0)), y = l * (second[i] ?? 0), c = w.colour[3 * i + k] ?? 0; pp += s * x * x; qq += s * y * y; pq += s * x * y; cp += s * c * x; cq += s * c * y; plain += s * c * l; weight += s * l * l; }
        // A colour that would fall below nothing or above white is held there, and the other makes up for it. Little seen of one tone, it leans on the whole.
        const base = plain / weight, lean = 0.02 * (pp + qq), A = pp + lean, B = qq + lean, det = A * B - pq * pq, hold = (x: number): number => Math.max(0, Math.min(1, x));
        let x = hold(((cp + lean * base) * B - (cq + lean * base) * pq) / det), y = hold(((cq + lean * base) * A - (cp + lean * base) * pq) / det);
        if (x === 0 || x === 1) y = hold((cq + lean * base - pq * x) / B); else if (y === 0 || y === 1) x = hold((cp + lean * base - pq * y) / A);
        one.push(x); two.push(y);
      }
      return { first: one as unknown as RGB, second: two as unknown as RGB };
    }),
  };
}

const srgb = (x: number): number => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
export const hexOf = (c: RGB): string => c.map((x) => Math.max(0, Math.min(255, Math.round(srgb(x)))).toString(16).padStart(2, '0')).join('');

/** At most 256 colours that stand for all second colours, and the number of each work's. */
export function listed(colours: readonly RGB[], weight: readonly number[]): { readonly list: string[]; readonly of: number[] } {
  const pts = colours.map((c) => c.map(srgb)), far = (a: readonly number[], b: readonly number[]): number => a.reduce((s, x, k) => s + (x - (b[k] ?? 0)) ** 2, 0), list: number[][] = [], gap = pts.map(() => Infinity);
  while (list.length < 256) {
    let at = 0;
    pts.forEach((_, i) => { if ((gap[i] ?? 0) * (weight[i] ?? 1) > (gap[at] ?? 0) * (weight[at] ?? 1)) at = i; });
    if ((gap[at] ?? 0) < 1) break;
    const c = [...(pts[at] ?? [])];
    list.push(c); pts.forEach((p, i) => { gap[i] = Math.min(gap[i] ?? 0, far(p, c)); });
  }
  let of: number[] = [];
  for (let round = 0; round < 12; round += 1) {
    of = pts.map((p) => { let b = 0, least = Infinity; list.forEach((c, k) => { const f = far(p, c); if (f < least) { least = f; b = k; } }); return b; });
    list.forEach((c, k) => { let s = 0; const m = [0, 0, 0]; of.forEach((o, i) => { if (o === k) { const w = weight[i] ?? 1; s += w; for (let q = 0; q < 3; q += 1) m[q] = (m[q] ?? 0) + w * (pts[i]?.[q] ?? 0); } }); if (s > 0) for (let q = 0; q < 3; q += 1) c[q] = (m[q] ?? 0) / s; });
  }
  return { list: list.map((c) => c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')), of };
}
