/**
 * Pares a closed skin (./solid.ts) down to a far shape of a few dozen triangles: edges are drawn together in the order that moves the surface least
 * (M. Garland and P. Heckbert's quadrics). The skin stays closed, no triangle turns over, and each stage asked for is kept on the way down.
 */
import type { Skin } from './solid.js';

type Q = Float64Array;
type P = [number, number, number];

interface Pair { readonly a: number; readonly b: number; readonly cost: number; readonly to: P; readonly stamp: number }

/** A heap of the cheapest pairs. */
class Heap {
  private readonly list: Pair[] = [];
  push(p: Pair): void {
    const l = this.list;
    l.push(p);
    for (let i = l.length - 1; i > 0;) { const up = (i - 1) >> 1, a = l[i], b = l[up]; if (!a || !b || b.cost <= a.cost) break; l[i] = b; l[up] = a; i = up; }
  }
  pop(): Pair | undefined {
    const l = this.list, top = l[0], last = l.pop();
    if (last && l.length > 0) {
      l[0] = last;
      for (let i = 0; ;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if ((l[c]?.cost ?? Infinity) < (l[k]?.cost ?? Infinity)) k = c; if (k === i) break; const a = l[i], b = l[k]; if (a && b) { l[i] = b; l[k] = a; } i = k; }
    }
    return top;
  }
}

const cross = (a: P, b: P, c: P): P => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };

/** The skin at each of `stages` triangles, the most first; a stage it cannot reach without tearing is the last it did reach. */
export function pare(skin: Skin, stages: readonly number[]): Skin[] {
  const n = skin.position.length / 3, pts = Array.from({ length: n }, (_, i): P => [skin.position[3 * i] ?? 0, skin.position[3 * i + 1] ?? 0, skin.position[3 * i + 2] ?? 0]);
  const faces: (P | null)[] = [], at: Set<number>[] = pts.map(() => new Set<number>()), q: Q[] = pts.map(() => new Float64Array(10)), stamp = new Int32Array(n), gone = new Uint8Array(n);
  for (let t = 0; t < skin.index.length; t += 3) { const f: P = [skin.index[t] ?? 0, skin.index[t + 1] ?? 0, skin.index[t + 2] ?? 0]; faces.push(f); for (const v of f) at[v]?.add(faces.length - 1); }
  const span = Math.max(...[0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k] ?? 0)) - Math.min(...pts.map((p) => p[k] ?? 0))));
  const point = (i: number): P => pts[i] ?? [0, 0, 0], plane = (f: P): void => {
    const [a, b, c] = f.map(point) as [P, P, P], m = cross(a, b, c), l = Math.hypot(...m);
    if (l < 1e-14) return;
    const x = m[0] / l, y = m[1] / l, z = m[2] / l, d = -(x * a[0] + y * a[1] + z * a[2]), w = l / 2;
    for (const v of f) { const Qv = q[v]; if (Qv) [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d].forEach((e, i) => { Qv[i] = (Qv[i] ?? 0) + e * w; }); }
  };
  for (const f of faces) if (f) plane(f);
  const err = (Qs: Q, [x, y, z]: P): number => { const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0, j = 0] = Qs; return a * x * x + 2 * b * x * y + 2 * c * x * z + 2 * d * x + e * y * y + 2 * f * y * z + 2 * g * y + h * z * z + 2 * i * z + j; };
  const around = (v: number): Set<number> => { const s = new Set<number>(); for (const f of at[v] ?? []) for (const u of faces[f] ?? []) if (u !== v) s.add(u); return s; };
  const pairOf = (a: number, b: number): Pair => {
    const Qa = q[a], Qb = q[b], Qs = new Float64Array(10);
    if (Qa && Qb) for (let i = 0; i < 10; i += 1) Qs[i] = (Qa[i] ?? 0) + (Qb[i] ?? 0);
    const pa = point(a), pb = point(b), mid: P = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2], long = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
    let to = mid, least = Infinity;
    const [A = 0, B = 0, C = 0, D = 0, E = 0, F = 0, G = 0, H = 0, I = 0] = Qs, det = A * (E * H - F * F) - B * (B * H - F * C) + C * (B * F - E * C), size = (A + E + H) / 3, tries: P[] = [mid, pa, pb];
    if (Math.abs(det) > 2e-3 * size ** 3) {
      const x = -(D * (E * H - F * F) - B * (G * H - F * I) + C * (G * F - E * I)) / det, y = -(A * (G * H - I * F) - D * (B * H - F * C) + C * (B * I - G * C)) / det, z = -(A * (E * I - F * G) - B * (B * I - G * C) + D * (B * F - E * C)) / det;
      if (Math.hypot(x - mid[0], y - mid[1], z - mid[2]) < 1.5 * long) tries.unshift([x, y, z]);
    }
    for (const t of tries) { const e = err(Qs, t); if (e < least - 1e-15) { least = e; to = t; } }
    return { a, b, cost: Math.max(0, least) + 1e-7 * span * long * long * long + 1e-9 * span * span * long, to, stamp: (stamp[a] ?? 0) + (stamp[b] ?? 0) };
  };
  const heap = new Heap();
  for (let v = 0; v < n; v += 1) for (const u of around(v)) if (u > v) heap.push(pairOf(v, u));
  /** Whether drawing `a` and `b` together at `to` keeps the skin whole and turns no triangle over. */
  const may = (a: number, b: number, to: P): boolean => {
    const na = around(a), shared = [...around(b)].filter((u) => na.has(u));
    if (shared.length !== 2) return false;
    for (const [v, other] of [[a, b], [b, a]] as const) for (const f of at[v] ?? []) {
      const face = faces[f];
      if (!face || face.includes(other)) continue;
      const was = cross(...(face.map(point) as [P, P, P])), now = cross(...(face.map((u) => (u === v ? to : point(u))) as [P, P, P])), l = Math.hypot(...was), m = Math.hypot(...now);
      if (m < 1e-12 || (l > 1e-12 && (was[0] * now[0] + was[1] * now[1] + was[2] * now[2]) / (l * m) < 0.25)) return false;
    }
    return true;
  };
  let left = faces.length;
  const out: Skin[] = [], keep = (): Skin => {
    const used = new Map<number, number>(), position: number[] = [], index: number[] = [];
    for (const f of faces) if (f) for (const v of f) { let k = used.get(v); if (k === undefined) { k = used.size; used.set(v, k); position.push(...point(v)); } index.push(k); }
    return { position, index };
  };
  for (const stage of stages) {
    while (left > stage) {
      const p = heap.pop();
      if (!p) break;
      if (gone[p.a] || gone[p.b] || p.stamp !== (stamp[p.a] ?? 0) + (stamp[p.b] ?? 0) || !may(p.a, p.b, p.to)) continue;
      const Qa = q[p.a], Qb = q[p.b];
      if (Qa && Qb) for (let i = 0; i < 10; i += 1) Qa[i] = (Qa[i] ?? 0) + (Qb[i] ?? 0);
      pts[p.a] = p.to; gone[p.b] = 1; stamp[p.a] = (stamp[p.a] ?? 0) + (stamp[p.b] ?? 0) + 1;
      for (const f of [...(at[p.b] ?? [])]) {
        const face = faces[f];
        if (!face) continue;
        if (face.includes(p.a)) { for (const v of face) at[v]?.delete(f); faces[f] = null; left -= 1; continue; }
        faces[f] = face.map((v) => (v === p.b ? p.a : v)) as P; at[p.a]?.add(f);
      }
      for (const u of around(p.a)) heap.push(pairOf(p.a, u));
    }
    out.push(keep());
  }
  return out;
}
