/** A small closed Catmull–Clark control net for branching forms. Cutting a rectangular
 * patch out of a chest gives an armhole. Its whole border becomes the first ring of
 * the upper arm. At both distances the skin across the joint is one surface.
 * Indices wind counter-clockwise from outside. Units are the artist's millimetres. */
import type { Out } from './out.js';
import { add, cross, dot, mul, sub } from './vec.js';
import type { V3 } from './vec.js';

type Face = readonly number[];
interface Net {
  readonly points: readonly V3[];
  readonly faces: readonly Face[];
}
const origin: V3 = [0, 0, 0];
const at = <T>(row: readonly T[], i: number): T => {
  const item = row[(i + row.length) % row.length];
  if (item === undefined) throw new Error('Empty row in carving');
  return item;
};

interface Edge { a: number; b: number; left: number; right: number }

/** For an edge shared by faces A and B, average its ends and both face centres.
 * The old vertices move by the rule (F + 2R + (n−3)P) / n. R is the average edge
 * midpoint. The final, unrefined step projects a control point to its limit. */
function refine({ points, faces }: Net, last: boolean): Net {
  const n = points.length, vertices = n + faces.length;
  const incident = points.map(() => 0);
  const neighbours = points.map(() => origin);
  const centres = points.map(() => origin);
  const middle = faces.map(face => mul(face.reduce((sum, i) => add(sum, at(points, i)), origin), 1 / face.length));
  const lines: Edge[] = [];
  const ids = new Map<number, number>();
  const splitFaces: number[][] = [];
  faces.forEach((face, f) => {
    const centre = at(middle, f);
    const edges = face.map((a, j) => {
      const b = at(face, j + 1);
      neighbours[a] = add(at(neighbours, a), at(points, b));
      centres[a] = add(at(centres, a), centre);
      incident[a] = at(incident, a) + 1;
      const key = Math.min(a, b) * n + Math.max(a, b);
      let id = ids.get(key);
      if (id === undefined) {
        id = lines.length;
        ids.set(key, id);
        lines.push({ a, b, left: f, right: -1 });
      } else {
        const e = at(lines, id);
        if (e.b !== a || e.right !== -1) throw new Error(`Misoriented joint ${String(a)} to ${String(b)}`);
        e.right = f;
      }
      return vertices + id;
    });
    if (!last) face.forEach((a, j) => { splitFaces.push([a, at(edges, j), n + f, at(edges, j - 1)]); });
  });
  const p = points.map((x, i) => {
    const count = at(incident, i);
    if (!count) return x; // Unused control points in a cut-out.
    const terms = add(at(centres, i), at(neighbours, i));
    if (!last) return mul(add(mul(x, count - 2), mul(terms, 1 / count)), 1 / count);
    // (n²P + 4 Σ edge neighbours + Σ opposite corners) / (n(n + 5)) for quads.
    return mul(add(mul(x, count * (count - 1)), add(mul(at(centres, i), 4), mul(at(neighbours, i), 2))), 1 / (count * (count + 5)));
  });
  if (!last) for (const c of middle) p.push(c);
  for (const e of lines) {
    if (e.right === -1) throw new Error(`Open joint between ${String(e.a)} and ${String(e.b)}`);
    if (!last) p.push(mul(add(add(at(points, e.a), at(points, e.b)), add(at(middle, e.left), at(middle, e.right))), .25));
  }
  return { points: p, faces: last ? faces : splitFaces };
}

/** Compute smooth vertex normals after choosing the shorter diagonal in each
 * quad. Only vertices belonging to the skin are emitted. */
function draw(out: Out, { points, faces }: Net): void {
  const normals = points.map(() => origin);
  const indices: number[] = [];
  const triangle = (a: number, b: number, c: number): void => {
    const p = at(points, a);
    const normal = cross(sub(at(points, b), p), sub(at(points, c), p));
    for (const i of [a, b, c]) {
      normals[i] = add(at(normals, i), normal);
      indices.push(i);
    }
  };
  for (const face of faces) {
    const a = at(face, 0), b = at(face, 1), c = at(face, 2), d = at(face, 3);
    const ac = sub(at(points, a), at(points, c)), bd = sub(at(points, b), at(points, d));
    if (face.length === 4 && dot(bd, bd) < dot(ac, ac)) {
      triangle(a, b, d);
      triangle(b, c, d);
    } else for (let j = 1; j < face.length - 1; j++) triangle(a, at(face, j), at(face, j + 1));
  }
  const used = new Set(indices);
  const index = points.map((p, i) => used.has(i) ? out.vertex(...p, ...at(normals, i)) : -1);
  for (const i of indices) out.idx.push(at(index, i));
}

export class Cage {
  private readonly points: V3[] = [];
  private readonly faces: number[][] = [];

  point(p: V3): number {
    this.points.push(p);
    return this.points.length - 1;
  }

  row(points: readonly V3[]): number[] {
    return points.map(p => this.point(p));
  }

  face(...corners: number[]): void {
    this.faces.push(corners);
  }

  join(before: Face, after: Face, omit?: (i: number) => boolean): void {
    if (before.length !== after.length) throw new Error('Ring sizes must agree');
    before.forEach((v, i) => {
      if (!omit?.(i)) this.face(v, at(before, i + 1), at(after, i + 1), at(after, i));
    });
  }

  /** Close a rounded end with a pole, avoiding high-sided non-planar polygons. */
  cap(row: Face, reverse = false, pole?: V3): void {
    const mid = this.point(pole ?? mul(row.reduce((p, i) => add(p, at(this.points, i)), origin), 1 / row.length));
    const boundary = reverse ? [...row].reverse() : row;
    boundary.forEach((p, i) => { this.face(mid, p, at(boundary, i + 1)); });
  }

  /** Join rows in order, leaving the patches for the limbs open. */
  skin(rows: readonly Face[], holes: readonly Patch[] = []): void {
    for (let j = 1; j < rows.length; j++) {
      this.join(at(rows, j - 1), at(rows, j), i => holes.some(h => i >= h.x && i < h.x + h.w && j > h.y && j <= h.y + h.h));
    }
  }

  /** Model small features on the subdivided surface so normals, silhouettes
   * and contacts all follow the same continuous deformation. */
  draw(out: Out, levels = out.far ? 0 : 2, warp?: (p: V3) => V3): void {
    let net: Net = { points: this.points, faces: this.faces };
    for (let i = 0; i < levels; i++) net = refine(net, false);
    const limit = refine(net, true);
    draw(out, warp ? { points: limit.points.map(warp), faces: limit.faces } : limit);
  }
}

export interface Patch { x: number; y: number; w: number; h: number }

/** Ordered rim of a hole in a skin. Offset sets where the first (front) point
 * of the new ring lies. Width and height count cells. */
export function opening(rows: readonly Face[], { x, y, w, h }: Patch, offset: number): number[] {
  const list: number[] = [];
  const run = (u: number, v: number, du: number, dv: number, count: number): void => {
    for (let i = 0; i < count; i++) list.push(at(at(rows, y + v + i * dv), x + u + i * du));
  };
  run(0, 0, 1, 0, w);
  run(w, 0, 0, 1, h);
  run(w, h, -1, 0, w);
  run(0, h, 0, -1, h);
  return list.map((_, i) => at(list, i + offset));
}
