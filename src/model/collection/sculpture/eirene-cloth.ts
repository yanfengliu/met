/** Carved layers of the peplos. The working grid is 3.55 mm a division, x to the right,
 * y down from the top of a measured elevation, z out of its plane. Axis ±1 turns a
 * sheet onto the side of the body, with x then measured along the gallery depth. */
import { curve } from './carve.js';
import type { Out } from './out.js';
import { clamp, cross, lerp, mix, noise, norm, sub } from './vec.js';
import type { V3 } from './vec.js';

export const point = (x: number, y: number, z: number): V3 => [x - 231.5, 579.5 - y, z];
export type Columns = readonly (readonly number[])[];

export function station(rows: Columns, x: number): number {
  let i = 0;
  while (i + 2 < rows.length && x > (rows[i + 1]?.[0] ?? 0)) i++;
  const a = rows[i]?.[0] ?? 0;
  return i + clamp((x - a) / ((rows[i + 1]?.[0] ?? 0) - a), 0, 1);
}

export function height(rows: Columns, x: number, column = 1): number {
  return curve(rows, station(rows, x), column);
}

export const grit = (u: number, v: number): number =>
  .74 * noise(u * .19, v * .18) + .31 * noise(u * .74, v * .81);

export interface Cut {
  x: number;
  y: number;
  front: number;
  back: number;
  /** A raised return, for example at the broken sandal. */
  rearY?: number;
  shade?: number;
  rearShade?: number;
  /** Bias the normal toward the preceding section along a sharp lip. */
  above?: number;
}

interface Edge {
  readonly steps: number;
  readonly carve: (x: number, z: number, depth: number) => number;
}

/** A deep groove might be only a few millimetres wide at the bottom. Area-weighted
 * smoothing there lets a long flank turn a small adjacent face inside-out. Break
 * the normals at those sharp transitions without changing any shared positions. */
function crease(o: Out, first: number): void {
  const p = o.pos, n = o.nor, idx = o.idx;
  for (let i = first; i < idx.length; i += 3) {
    const a = 3 * (idx[i] ?? 0), b = 3 * (idx[i + 1] ?? 0), c = 3 * (idx[i + 2] ?? 0);
    const ux = (p[b] ?? 0) - (p[a] ?? 0), vx = (p[c] ?? 0) - (p[a] ?? 0);
    const uy = (p[b + 1] ?? 0) - (p[a + 1] ?? 0), vy = (p[c + 1] ?? 0) - (p[a + 1] ?? 0);
    const uz = (p[b + 2] ?? 0) - (p[a + 2] ?? 0), vz = (p[c + 2] ?? 0) - (p[a + 2] ?? 0);
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (let j = i; j < i + 3; j++) {
      const v = idx[j] ?? 0, k = 3 * v;
      const nx = n[k] ?? 0, ny = n[k + 1] ?? 0, nz = n[k + 2] ?? 0;
      const facing = nx * x + ny * y + nz * z;
      if (facing > 0) continue;
      // On large facets retain the component tangent to the face. A single
      // flat normal there would turn a whole fold into a dark triangle.
      const area = Math.max(1e-12, Math.hypot(x, y, z));
      const t = o.far ? .93 / (.19 - facing / area) * area : 0;
      idx[j] = o.vertex(p[k] ?? 0, p[k + 1] ?? 0, p[k + 2] ?? 0,
        x + t * nx, y + t * ny, z + t * nz, o.shade[v]);
    }
  }
}

/** Two related elevations closed individually along the top break and three hems.
 * The rim can be very concave, so the cuts run across rather than to a central fan.
 * Use the same stored endpoints at the folds even when the face normals split. */
export function cloth(o: Out, nx: number, ny: number, at: (i: number, j: number) => Cut, axis = 0, crown?: Edge): void {
  const first = o.idx.length;
  const rows: Cut[] = [];
  const front: V3[] = [], back: V3[] = [];
  const k = (i: number, j: number): number => i + j * (nx + 1);
  const locate = (x: number, y: number, z: number): V3 => axis ? [axis * z, 579.5 - y, -axis * x] : point(x, y, z);
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const c = at(i, j);
      rows.push(c);
      front.push(locate(c.x, c.y, c.front));
      back.push(locate(c.x, c.rearY ?? c.y, c.back));
    }
  }
  const zero: V3 = [0, 0, 0];
  const start = o.grid(nx + 1, ny + 1, (i, j) => front[k(i, j)] ?? zero, {
    flip: true, shade: (i, j) => rows[k(i, j)]?.shade ?? 1,
  });
  // The narrow underside of a fold can be entirely lost in area-weighted
  // normals at a distance. Use the tangent of that face at its lower edge.
  if (o.far) {
    for (let j = 1; j < ny; j++) {
      for (let i = 1; i < nx; i++) {
        const id = k(i, j), weight = rows[id]?.above;
        if (!weight) continue;
        const u = sub(front[id + 1] ?? zero, front[id - 1] ?? zero);
        const v = sub(front[id] ?? zero, front[k(i, j - 1)] ?? zero);
        const p = 3 * (start + id);
        const base: V3 = [o.nor[p] ?? 0, o.nor[p + 1] ?? 0, o.nor[p + 2] ?? 1];
        const n = norm(lerp(base, norm(cross(v, u)), weight));
        for (let c = 0; c < 3; c++) o.nor[p + c] = Math.fround(n[c] ?? 0);
      }
    }
  }
  o.grid(nx + 1, ny + 1, (i, j) => back[k(i, j)] ?? zero, {
    shade: (i, j) => rows[k(i, j)]?.rearShade ?? 1,
  });
  const rim = (n: number, edge: (i: number) => number, flip: boolean, shade: number, detail?: Edge): void => {
    const nd = detail?.steps ?? 1;
    o.grid(n + 1, nd + 1, (i, j) => {
      const id = edge(i), c = rows[id];
      if (j === 0) return front[id] ?? zero;
      if (j === nd || !detail || !c) return back[id] ?? zero;
      const t = j / nd, z = mix(c.front, c.back, t);
      return locate(c.x, mix(c.y, c.rearY ?? c.y, t) + detail.carve(c.x, z, t), z);
    }, { flip, shade: () => shade });
  };
  rim(nx, i => k(i, 0), false, .96, crown);
  rim(nx, i => k(i, ny), true, .81);
  const side = (i: number): void => {
    if (!crown) {
      rim(ny, j => k(i, j), !i, .91);
      return;
    }
    // The top is sampled more densely than the hems. Carry those extra points as
    // far as the first row, closing that edge with two shallow triangular fans.
    o.grid(2, crown.steps + 1, (j, l) => {
      const c = rows[k(i, j)];
      if (!c) return zero;
      if (!l) return front[k(i, j)] ?? zero;
      if (l === crown.steps) return back[k(i, j)] ?? zero;
      if (j) return (l * 2 > crown.steps ? back : front)[k(i, j)] ?? zero;
      const t = l / crown.steps, z = mix(c.front, c.back, t);
      return locate(c.x, mix(c.y, c.rearY ?? c.y, t) + crown.carve(c.x, z, t), z);
    }, { flip: !i, shade: () => .91 });
    rim(ny - 1, j => k(i, j + 1), !i, .91);
  };
  side(0);
  side(nx);
  crease(o, first);
}
