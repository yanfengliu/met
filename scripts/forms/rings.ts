/**
 * A far shape turned in rings: the solid of a work (./solid.ts) is cut across an axis, each cut read as a few points round its middle, and only the cuts kept
 * that hold the outline best. Four points make tiers of boxes, six or eight a figure or a pot. The shape is closed, and its normals run smoothly round it.
 */
import { ShapeUtils, Vector2 } from 'three';

import { PAD } from './solid.js';
import type { Grid } from './solid.js';
import type { Cornered } from './corners.js';

type P = readonly [number, number, number];
/** The points of one cut, in shares of the box. */
type Ring = readonly (readonly [number, number])[];

/** Every cut across `axis`, read at `sides` points; empty cuts take their neighbour's. With `whole` all cuts are one, the outline seen along the axis. */
function cuts({ solid, wide, n }: Grid, axis: 0 | 1 | 2, sides: number, whole = false): Ring[] {
  const step = [1, wide[0], wide[0] * wide[1]], u = axis === 0 ? 2 : 0, v = axis === 1 ? 2 : 1, long = n[axis] ?? 1, nu = n[u] ?? 1, nv = n[v] ?? 1, out: (Ring | null)[] = [];
  const full = (k: number, a: number, b: number): boolean => (solid[PAD * (step[0] ?? 1) + PAD * (step[1] ?? 1) + PAD * (step[2] ?? 1) + k * (step[axis] ?? 1) + a * (step[u] ?? 1) + b * (step[v] ?? 1)] ?? 0) !== 0, all = Array.from({ length: long }, (_, k) => k);
  for (let k = 0; k < (whole ? 1 : long); k += 1) {
    const cells: [number, number][] = [];
    for (let b = 0; b < nv; b += 1) for (let a = 0; a < nu; a += 1) if (whole ? all.some((j) => full(j, a, b)) : full(k, a, b)) cells.push([a, b]);
    if (cells.length === 0) { out.push(null); continue; }
    const su = (a: number): number => a / nu - 0.5, sv = (b: number): number => (axis === 1 ? b / nv - 0.5 : b / nv);
    if (sides === 4) {
      const lo = [Math.min(...cells.map((c) => c[0])), Math.min(...cells.map((c) => c[1]))] as const, hi = [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1] as const;
      out.push([[su(hi[0]), sv(hi[1])], [su(hi[0]), sv(lo[1])], [su(lo[0]), sv(lo[1])], [su(lo[0]), sv(hi[1])]]);
      continue;
    }
    // Six points leave a flat side to the front, so that the ring is as wide as the cut from there.
    const cu = cells.reduce((s, c) => s + c[0] + 0.5, 0) / cells.length, cv = cells.reduce((s, c) => s + c[1] + 0.5, 0) / cells.length, half = Math.PI / sides, turn = sides === 6 ? half : 0;
    // Wide things are read in their own proportions: a direction is one of the ellipse the cut would be.
    const ru = Math.max(0.5, ...cells.map((c) => Math.abs(c[0] + 0.5 - cu) + 0.5)), rv = Math.max(0.5, ...cells.map((c) => Math.abs(c[1] + 0.5 - cv) + 0.5)), reach = new Array<number>(sides).fill(0);
    for (const [a, b] of cells) for (const [da, db] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const x = (a + da - cu) / ru, y = (b + db - cv) / rv, r = Math.hypot(x, y), angle = Math.atan2(x, y);
      for (let i = 0; i < sides; i += 1) { const off = Math.abs(((angle - turn - (2 * Math.PI * i) / sides) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (off <= half * 1.02) reach[i] = Math.max(reach[i] ?? 0, r * Math.cos(off)); }
    }
    const ring = reach.map((r, i): readonly [number, number] => { const a = turn + (2 * Math.PI * i) / sides, k = Math.max(0.12, r); return [cu + ru * k * Math.sin(a), cv + rv * k * Math.cos(a)]; });
    // Then the ring is given the breadth and the depth of the cut.
    const to = (q: 0 | 1): ((x: number) => number) => { const a = Math.min(...ring.map((p) => p[q])), b = Math.max(...ring.map((p) => p[q])), lo = Math.min(...cells.map((c) => c[q])), hi = Math.max(...cells.map((c) => c[q])) + 1; return (x) => lo + ((x - a) / Math.max(1e-6, b - a)) * (hi - lo); }, fu = to(0), fv = to(1);
    out.push(ring.map(([a, b]): readonly [number, number] => [su(fu(a)), sv(fv(b))]));
  }
  const some = out.findIndex((r) => r !== null);
  let last = out[Math.max(0, some)] ?? [];
  return out.map((r) => (last = r ?? last));
}

/** For each number of bands up to `most`, the cuts that lose least between them: indices of rings, the first and the last among them. `heed` says how much a cut counts. */
function chosen(rings: readonly Ring[], most: number, heed: (share: number) => number): number[][] {
  const n = rings.length, off = (a: number, b: number): number => {
    let sum = 0;
    const A = rings[a] ?? [], B = rings[b] ?? [];
    for (let k = a + 1; k < b; k += 1) (rings[k] ?? []).forEach((p, i) => { const t = (k - a) / (b - a), x = (A[i]?.[0] ?? 0) * (1 - t) + (B[i]?.[0] ?? 0) * t - p[0], y = (A[i]?.[1] ?? 0) * (1 - t) + (B[i]?.[1] ?? 0) * t - p[1]; sum += heed(k / n) * (x * x + y * y); });
    return sum;
  };
  const cost = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_unused, b) => (b > a ? off(a, b) : 0)));
  let best = Array.from({ length: n }, (_, b) => cost[0]?.[b] ?? 0);
  const from: number[][] = [new Array<number>(n).fill(0)], out: number[][] = [[0, n - 1]];
  for (let m = 2; m <= most; m += 1) {
    const next = new Array<number>(n).fill(Infinity), back = new Array<number>(n).fill(0);
    for (let b = m; b < n; b += 1) for (let a = m - 1; a < b; a += 1) { const s = (best[a] ?? Infinity) + (cost[a]?.[b] ?? 0); if (s < (next[b] ?? Infinity)) { next[b] = s; back[b] = a; } }
    from.push(back); best = next;
    const path = [n - 1];
    for (let k = m - 1, b = n - 1; k > 0; k -= 1) { b = from[k]?.[b] ?? 0; path.unshift(b); }
    out.push([0, ...path]);
  }
  return out;
}

const SMOOTH = Math.cos((50 * Math.PI) / 180);

/** The shapes in rings across `axis`, by `sides`, one for each number of bands up to `most`; in metres on the middle of their foot. */
export function turned(grid: Grid, axis: 0 | 1 | 2, sides: number, most: number, heed: (share: number) => number = () => 1): Cornered[] {
  const rings = cuts(grid, axis, sides), n = rings.length, size = grid.size, u = axis === 0 ? 2 : 0, v = axis === 1 ? 2 : 1;
  const place = (k: number, i: number, t: number): P => { const p = [0, 0, 0], q = rings[k]?.[i] ?? [0, 0]; p[u] = q[0] * (size[u] ?? 1); p[v] = q[1] * (size[v] ?? 1); p[axis] = (t - (axis === 1 ? 0 : 0.5)) * (size[axis] ?? 1); return p as unknown as P; };
  return chosen(rings, Math.min(most, n - 1), heed).map((rows) => {
    const at = rows.map((k, j) => Array.from({ length: sides }, (_, i) => place(k, i, j === 0 ? 0 : j === rows.length - 1 ? 1 : (k + 0.5) / n)));
    return built(at, sides, axis);
  });
}

/** The outline seen along `axis`, as thick as the work: what a plate on its stand, a shield or a coat laid out is from afar. */
export function cutOut(grid: Grid, axis: 0 | 1 | 2, sides: number): Cornered {
  const ring = cuts(grid, axis, sides, true)[0] ?? [], size = grid.size, u = axis === 0 ? 2 : 0, v = axis === 1 ? 2 : 1;
  return built([0, 1].map((t) => ring.map((q): P => { const p = [0, 0, 0]; p[u] = q[0] * (size[u] ?? 1); p[v] = q[1] * (size[v] ?? 1); p[axis] = (t - (axis === 1 ? 0 : 0.5)) * (size[axis] ?? 1); return p as unknown as P; })), sides, axis);
}

function built(at: readonly (readonly P[])[], sides: number, axis: 0 | 1 | 2): Cornered {
  const out: { position: number[]; normal: number[]; index: number[] } = { position: [], normal: [], index: [] }, sharp = sides === 4;
  const put = (p: P, n: P): number => { const l = Math.hypot(...n) || 1; out.position.push(...p); out.normal.push(n[0] / l, n[1] / l, n[2] / l); return out.position.length / 3 - 1; };
  // Rings run round their axis the right-handed way when cut across x or y, and the other way across z.
  const flip = axis === 2, P0 = (j: number, i: number): P => at[j]?.[((i % sides) + sides) % sides] ?? [0, 0, 0], sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sign = (p: P): P => (flip ? [-p[0], -p[1], -p[2]] : p), unit = (p: P): P => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
  /** The normal of band `j` at side `i`, or of the face from `i` to the next when faces are flat. */
  const across = (j: number, i: number): P => { const a = sharp ? sub(P0(j, i + 1), P0(j, i)) : sub(P0(j, i + 1), P0(j, i - 1)), b = sharp ? sub(P0(j + 1, i + 1), P0(j + 1, i)) : sub(P0(j + 1, i + 1), P0(j + 1, i - 1)), up = sharp ? sub([(P0(j + 1, i)[0] + P0(j + 1, i + 1)[0]) / 2, (P0(j + 1, i)[1] + P0(j + 1, i + 1)[1]) / 2, (P0(j + 1, i)[2] + P0(j + 1, i + 1)[2]) / 2], [(P0(j, i)[0] + P0(j, i + 1)[0]) / 2, (P0(j, i)[1] + P0(j, i + 1)[1]) / 2, (P0(j, i)[2] + P0(j, i + 1)[2]) / 2]) : sub(P0(j + 1, i), P0(j, i)); return unit(sign(cross([a[0] + b[0], a[1] + b[1], a[2] + b[2]], up))); };
  const bands = at.length - 1, face = (a: number, b: number, c: number): void => { if (flip) out.index.push(a, c, b); else out.index.push(a, b, c); };
  const low: number[][] = [], high: number[][] = [];
  for (let j = 0; j < bands; j += 1) {
    low.push([]); high.push([]);
    for (let i = 0; i < sides; i += 1) {
      const n = across(j, i), below = j > 0 ? across(j - 1, i) : null, above = j < bands - 1 ? across(j + 1, i) : null, dot = (p: P | null): number => (p ? p[0] * n[0] + p[1] * n[1] + p[2] * n[2] : -1);
      const add = (p: P | null): P => (p && dot(p) > SMOOTH ? [n[0] + p[0], n[1] + p[1], n[2] + p[2]] : n);
      const lower = add(below), upper = add(above);
      if (sharp) { low[j]?.push(put(P0(j, i), lower), put(P0(j, i + 1), lower)); high[j]?.push(put(P0(j + 1, i), upper), put(P0(j + 1, i + 1), upper)); }
      else { const shared = j > 0 && below && dot(below) > SMOOTH ? high[j - 1]?.[i] : undefined; low[j]?.push(shared ?? put(P0(j, i), lower)); high[j]?.push(put(P0(j + 1, i), upper)); }
    }
    for (let i = 0; i < sides; i += 1) {
      const [a, b, c, d] = sharp ? [low[j]?.[2 * i], low[j]?.[2 * i + 1], high[j]?.[2 * i + 1], high[j]?.[2 * i]] : [low[j]?.[i], low[j]?.[(i + 1) % sides], high[j]?.[(i + 1) % sides], high[j]?.[i]];
      face(a ?? 0, b ?? 0, c ?? 0); face(a ?? 0, c ?? 0, d ?? 0);
    }
  }
  const way: P = axis === 0 ? [1, 0, 0] : axis === 1 ? [0, 1, 0] : [0, 0, 1];
  for (const [j, s] of [[0, -1], [bands, 1]] as const) {
    const ring = Array.from({ length: sides }, (_, i) => put(P0(j, i), [way[0] * s, way[1] * s, way[2] * s]));
    // A narrow end can be concave, with a bite out of either side. A fan from its first point can then fold back through itself.
    const plan = ring.map((_, i) => {
      const [x, y, z] = P0(j, i);
      return axis === 0 ? new Vector2(y, z) : axis === 1 ? new Vector2(z, x) : new Vector2(y, x);
    });
    const first = plan[0] ?? new Vector2();
    const fan = plan.every((p, i) => i < 2 || (plan[i - 1] ?? first).clone().sub(first).cross(p.clone().sub(first)) > 0);
    const cap = fan ? Array.from({ length: sides - 2 }, (_, i) => [0, i + 1, i + 2]) : ShapeUtils.triangulateShape(plan, []);
    for (const [a = 0, b = 0, c = 0] of cap) face(ring[a] ?? 0, ring[s > 0 ? b : c] ?? 0, ring[s > 0 ? c : b] ?? 0);
  }
  return out;
}
