/** Join the irregularly sampled face to the subdivided body at a level
 * collar. This keeps the sloping nape continuous in the rear view. */
import { Cage } from './cage.js';
import { Out } from './out.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

export class Collar extends Cage {
  private triangles = 0;
  private first = -1;
  private after = -1;
  private readonly far: boolean;

  constructor(far: boolean) {
    super();
    this.far = far;
  }

  override face(...corners: number[]): void {
    super.face(...corners);
    // Cage draws control faces in order. Two refinements create one
    // quad per corner and then four quads per quad.
    this.triangles += this.far ? corners.length - 2 : corners.length * 8;
  }

  override cap(row: readonly number[], reverse = false, pole?: V3): void {
    const neck = this.first === -1;
    // Also remove one guard row. Its continuation keeps the rim tangent to the neck.
    if (neck) this.first = this.triangles - row.length * (this.far ? 2 : 32);
    super.cap(row, reverse, pole);
    if (neck) this.after = this.triangles;
  }

  /** Subdivide through the cap so all the limit positions are defined,
   * then retain only its oriented border, starting at the throat. */
  open(o: Out, warp: (p: V3) => V3): number[] {
    const closed = new Out('bronze', this.far);
    this.draw(closed, this.far ? 0 : 2, warp);
    const lo = 3 * this.first, hi = 3 * this.after, n = closed.vertexCount;
    const rim = new Set<number>();
    const used = new Uint8Array(n);
    for (let i = 0; i < closed.idx.length; i++) {
      const a = closed.idx[i] ?? 0;
      if (i < lo || i >= hi) used[a] = 1;
      else {
        const b = closed.idx[i + (i % 3 === 2 ? -2 : 1)] ?? 0;
        if (!rim.delete(b * n + a)) rim.add(a * n + b);
      }
    }
    const map = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      if (used[i]) {
        const p = closed.pos, v = closed.nor, j = i * 3;
        map[i] = o.vertex(p[j] ?? 0, p[j + 1] ?? 0, p[j + 2] ?? 0, v[j] ?? 0, v[j + 1] ?? 1, v[j + 2] ?? 0);
      }
    }
    for (let i = 0; i < closed.idx.length; i++) {
      if (i < lo || i >= hi) o.idx.push(map[closed.idx[i] ?? 0] ?? 0);
    }
    const next = new Map<number, number>();
    let start = 0, best = Infinity;
    for (const edge of rim) {
      const a = map[Math.floor(edge / n)] ?? 0, b = map[edge % n] ?? 0;
      next.set(a, b);
      const score = ((o.pos[a * 3] ?? 0) + 11.34) ** 2 + ((o.pos[a * 3 + 2] ?? 0) - 3.64) ** 2;
      if (score < best) { start = a; best = score; }
    }
    const length = this.far ? 24 : 96;
    if (next.size !== length) throw new Error('Lost the neck rim');
    const loop: number[] = [];
    for (let i = start; loop.length < length; i = next.get(i) ?? -1) loop.push(i);
    return loop;
  }
}

/** The two rings on the join need normals from both grids. */
export function blend(o: Out, loop: readonly number[], first: number): void {
  const border = new Map<number, number[]>();
  loop.forEach((k, j) => {
    border.set(k, [0, 0, 0]);
    border.set(first + j, [0, 0, 0]);
  });
  const p = o.pos;
  for (let i = 0; i < o.idx.length; i += 3) {
    const a = o.idx[i] ?? 0, b = o.idx[i + 1] ?? 0, c = o.idx[i + 2] ?? 0;
    if (!border.has(a) && !border.has(b) && !border.has(c)) continue;
    const u = (n: number, j: number): number => (p[n * 3 + j] ?? 0) - (p[a * 3 + j] ?? 0);
    const x = u(b, 1) * u(c, 2) - u(b, 2) * u(c, 1);
    const y = u(b, 2) * u(c, 0) - u(b, 0) * u(c, 2);
    const z = u(b, 0) * u(c, 1) - u(b, 1) * u(c, 0);
    for (const k of [a, b, c]) {
      const v = border.get(k);
      if (!v) continue;
      v[0] = (v[0] ?? 0) + x;
      v[1] = (v[1] ?? 0) + y;
      v[2] = (v[2] ?? 0) + z;
    }
  }
  for (const [k, normal] of border) {
    const length = Math.hypot(...normal);
    normal.forEach((v, j) => { o.nor[3 * k + j] = Math.fround(v / length); });
  }
  // Smooth the reflection across the change in row spacing. Limit the
  // filter to the throat, keeping the projecting chin and clavicles sharp.
  const neighbours = new Map<number, number[]>();
  for (let j = 0; j < o.idx.length; j++) {
    const k = o.idx[j] ?? 0;
    const y = p[3 * k + 1] ?? 0;
    if (y < 197.7 || y > 204.9 || Math.abs((p[3 * k] ?? 0) + 7) > 12) continue;
    const next = o.idx[j + (j % 3 === 2 ? -2 : 1)] ?? 0;
    const list = neighbours.get(k) ?? [];
    list.push(next);
    neighbours.set(k, list);
  }
  const pass = new Map<number, number[]>();
  for (let i = 0; i < (o.far ? 1 : 5); i++) {
    for (const [k, list] of neighbours) {
      const strength = .81 * smooth(3.62, 1.31, Math.abs((p[3 * k + 1] ?? 0) - 201.27));
      const v = [0, 1, 2].map(j => {
        const sum = list.reduce((s, id) => s + (o.nor[3 * id + j] ?? 0), 0);
        return strength * sum / list.length + (1 - strength) * (o.nor[3 * k + j] ?? 0);
      });
      pass.set(k, v);
    }
    for (const [k, v] of pass) {
      const length = Math.hypot(...v);
      v.forEach((d, j) => { o.nor[3 * k + j] = Math.fround(d / length); });
    }
  }
}
