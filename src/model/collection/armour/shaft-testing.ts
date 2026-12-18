/**
 * A test helper (imported only by `*.test.ts`): how far every other part of a built armour stands off the surface of one of its parts that is a
 * shaft, its lance (docs/design/spec.md, Collection: Armours).
 * - The shaft is read from its vertices: its axis their main direction through their centroid, by power iteration on their spread, and at each
 *   centimetre along the axis its widest radius within 2 cm, so a taper, a grip or a square tube is read by its widest there.
 * - Every triangle of every other part but those left out is read whole, its vertices, edges and face: cut into the centimetre slabs across the
 *   axis that it meets within the shaft's length, each piece's nearest point to the axis is found exactly in the plane across the axis, none when
 *   the axis passes through it, and its clearance is that distance less the slab's radius. A part level with neither end of the shaft is not near it.
 * Bound: the shaft is read as no thinner anywhere than its widest within 2 cm, and a slab is a centimetre deep.
 */
import type { Built } from './built.js';

/** The least clearance of the other parts from the shaft's surface, metres (below 0 inside it), and the part where it is. */
export interface Clearance {
  readonly clear: number;
  readonly part: string;
}

/** A point of a triangle: how far along the axis, and where across it. */
type Across = readonly [t: number, a: number, b: number];

/** The pieces of the polygon `points` between `t0` and `t1` along the axis (Sutherland and Hodgman against the two planes). */
function slab(points: readonly Across[], t0: number, t1: number): Across[] {
  const clip = (polygon: readonly Across[], inside: (p: Across) => number): Across[] => {
    const out: Across[] = [];
    polygon.forEach((p, k) => {
      const q = polygon[(k + 1) % polygon.length] ?? p;
      const [dp, dq] = [inside(p), inside(q)];
      if (dp >= 0) out.push(p);
      if ((dp >= 0) !== (dq >= 0)) {
        const s = dp / (dp - dq);
        out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1]), p[2] + s * (q[2] - p[2])]);
      }
    });
    return out;
  };
  return clip(clip(points, (p) => p[0] - t0), (p) => t1 - p[0]);
}

/** The distance from the axis to the polygon `points` across it: none when the axis passes through it, else to its nearest edge. */
function fromAxis(points: readonly Across[]): number {
  let [above, below] = [false, false];
  let least = Infinity;
  points.forEach((p, k) => {
    const q = points[(k + 1) % points.length] ?? p;
    const [ea, eb] = [q[1] - p[1], q[2] - p[2]];
    const cross = ea * -p[2] - eb * -p[1];
    if (cross > 0) above = true;
    if (cross < 0) below = true;
    const length = ea * ea + eb * eb;
    const s = length === 0 ? 0 : Math.min(1, Math.max(0, -(p[1] * ea + p[2] * eb) / length));
    least = Math.min(least, Math.hypot(p[1] + s * ea, p[2] + s * eb));
  });
  return points.length >= 3 && above !== below ? 0 : least;
}

/** How far every part of `built` but `shaft` and those of `skip` stands off `shaft`'s surface, by every point of their triangles (see the header). */
export function shaftClearance(built: Pick<Built, 'mesh' | 'partOf' | 'partNames'>, shaft: string, skip: readonly string[]): Clearance {
  const p = built.mesh.position;
  const at = (i: number): number => p[i] ?? 0;
  const own = built.partNames.indexOf(shaft);
  const left = new Set([own, ...skip.map((name) => built.partNames.indexOf(name))]);
  if (left.has(-1)) throw new Error(`The build has no part "${shaft}", or one of ${skip.join(', ')}.`);
  const verts = [...built.partOf.keys()].filter((v) => built.partOf[v] === own);
  const c = [0, 1, 2].map((k) => verts.reduce((sum, v) => sum + at(v * 3 + k), 0) / verts.length);
  const rel = (v: number): number[] => [0, 1, 2].map((k) => at(v * 3 + k) - (c[k] ?? 0));
  const dot = (x: readonly number[], y: readonly number[]): number => (x[0] ?? 0) * (y[0] ?? 0) + (x[1] ?? 0) * (y[1] ?? 0) + (x[2] ?? 0) * (y[2] ?? 0);
  const unit = (x: readonly number[]): number[] => x.map((e) => e / Math.hypot(...x));
  // The axis: the main direction of the shaft's vertices about their centroid; then two directions across it.
  let d = [0, 1, 0];
  for (let i = 0; i < 30; i++) {
    const next = [0, 0, 0];
    for (const v of verts) {
      const q = rel(v);
      const s = dot(q, d);
      for (let k = 0; k < 3; k++) next[k] = (next[k] ?? 0) + (q[k] ?? 0) * s;
    }
    d = unit(next);
  }
  const side = Math.abs(d[0] ?? 0) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = unit([(d[1] ?? 0) * (side[2] ?? 0) - (d[2] ?? 0) * (side[1] ?? 0), (d[2] ?? 0) * (side[0] ?? 0) - (d[0] ?? 0) * (side[2] ?? 0), (d[0] ?? 0) * (side[1] ?? 0) - (d[1] ?? 0) * (side[0] ?? 0)]);
  const w = [(d[1] ?? 0) * (u[2] ?? 0) - (d[2] ?? 0) * (u[1] ?? 0), (d[2] ?? 0) * (u[0] ?? 0) - (d[0] ?? 0) * (u[2] ?? 0), (d[0] ?? 0) * (u[1] ?? 0) - (d[1] ?? 0) * (u[0] ?? 0)];
  const across = (v: number): Across => {
    const q = rel(v);
    return [dot(q, d), dot(q, u), dot(q, w)];
  };
  // The shaft's widest radius at each centimetre along it, and within 2 cm of each.
  const widest = new Map<number, number>();
  for (const v of verts) {
    const [t, a, b] = across(v);
    const bin = Math.round(t * 100);
    widest.set(bin, Math.max(widest.get(bin) ?? 0, Math.hypot(a, b)));
  }
  const bins = [...widest.keys()];
  const [lo, hi] = [Math.min(...bins), Math.max(...bins)];
  const radius = (bin: number): number => Math.max(...[-2, -1, 0, 1, 2].map((k) => widest.get(bin + k) ?? 0));
  const most = Math.max(...widest.values());
  let nearest: Clearance = { clear: Infinity, part: '' };
  const index = built.mesh.index;
  for (let f = 0; f + 2 < index.length; f += 3) {
    const corners = [index[f] ?? 0, index[f + 1] ?? 0, index[f + 2] ?? 0];
    const part = built.partOf[corners[0] ?? 0] ?? -1;
    if (left.has(part)) continue;
    const points = corners.map(across);
    // Nothing of a triangle is nearer the axis than its nearest corner less its longest side across it.
    const reach = Math.min(...points.map(([, a, b]) => Math.hypot(a, b))) - Math.max(...points.map((p, k) => {
      const q = points[(k + 1) % 3] ?? p;
      return Math.hypot(q[1] - p[1], q[2] - p[2]);
    }));
    if (reach - most >= nearest.clear || reach - most > 0.05) continue;
    const ts = points.map(([t]) => t);
    for (let bin = Math.max(lo, Math.round(Math.min(...ts) * 100)); bin <= Math.min(hi, Math.round(Math.max(...ts) * 100)); bin++) {
      const piece = slab(points, (bin - 0.5) / 100, (bin + 0.5) / 100);
      if (piece.length === 0) continue;
      const clear = fromAxis(piece) - radius(bin);
      if (clear < nearest.clear) nearest = { clear, part: built.partNames[part] ?? 'no part' };
    }
  }
  return nearest;
}
