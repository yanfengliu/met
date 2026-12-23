/** From cloth that has settled to a part that can be drawn: facings that run on across the joins, the sheet with its seams, and three meshes. */
import { Sheet } from '../draw/atlas.js';
import type { Paint, Rect } from '../draw/atlas.js';
import { MeshBuilder, addGrid } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import type { Hold } from '../rig/weights.js';
import type { V3 } from '../rig/skeleton.js';
import { idAt } from './pattern.js';
import type { Garment, Strip } from './pattern.js';

export interface Piece {
  readonly strip: Strip;
  readonly rect: Rect;
  readonly hold: (p: V3) => Hold;
  /** Seams, stitches and prints by row, column and the place on the garment as cut. */
  readonly paint?: (row: number, col: number, cut: V3, into: Paint) => void;
  /** Sky that bigger things nearby leave, 0 to 1. */
  readonly shade?: (p: V3, n: V3) => number;
  readonly skip?: (row: number, col: number) => boolean;
}

export interface Part {
  readonly sheet: Sheet;
  readonly meshes: readonly Mesh[];
}

/** Which way each point faces, over all strips at once. */
export function facingsOf(g: Garment, x: Float64Array): Float64Array {
  const n = new Float64Array(x.length);
  const get = (i: number): V3 => [x[i * 3] ?? 0, x[i * 3 + 1] ?? 0, x[i * 3 + 2] ?? 0];
  const face = (a: number, b: number, c: number): void => {
    const p = get(a), q = get(b), r = get(c);
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const;
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const;
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) n[i * 3 + k] = (n[i * 3 + k] ?? 0) + (f[k] ?? 0);
  };
  for (const s of g.strips) {
    const cols = s.closed ? s.cols : s.cols - 1;
    for (let i = 0; i + 1 < s.rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = idAt(s, i, j), b = idAt(s, i, j + 1), c = idAt(s, i + 1, j), d = idAt(s, i + 1, j + 1);
        // Both ways of halving a quad, so no diagonal shows.
        for (const [p, q, r] of [[a, c, b], [b, c, d], [a, c, d], [a, d, b]] as const) if (s.flip) face(p, r, q); else face(p, q, r);
      }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i] ?? 0, n[i + 1] ?? 0, n[i + 2] ?? 0) || 1;
    for (let k = 0; k < 3; k++) n[i + k] = (n[i + k] ?? 0) / l;
  }
  return n;
}

/** Reads a strip's points between its rows and columns: a curve through four each way, straight at the edges. Sheets are read row by row, so the last row is kept. */
export function sampler(s: Strip, x: Float64Array, curved = true): (row: number, col: number, into: Float64Array) => void {
  const wr = new Float64Array(4), wc = new Float64Array(4), { ids, cols, rows, closed } = s, line = new Float64Array(cols * 3);
  let at = NaN;
  const weigh = (t: number, w: Float64Array): void => {
    const t2 = t * t, t3 = t2 * t;
    w[0] = curved ? (-t3 + 2 * t2 - t) / 2 : 0;
    w[1] = curved ? (3 * t3 - 5 * t2 + 2) / 2 : 1 - t;
    w[2] = curved ? (-3 * t3 + 4 * t2 + t) / 2 : t;
    w[3] = curved ? (t3 - t2) / 2 : 0;
  };
  const blend = (row: number): void => {
    const i = Math.min(rows - 2, Math.max(0, Math.floor(row)));
    weigh(row - i, wr);
    line.fill(0);
    for (let u = 0; u < 4; u++) {
      const w = wr[u] ?? 0;
      if (w === 0) continue;
      const from = Math.min(rows - 1, Math.max(0, i + u - 1)) * cols;
      for (let j = 0, k = 0; j < cols; j++) {
        const id = (ids[from + j] ?? 0) * 3;
        for (let c = 0; c < 3; c++, k++) line[k] = (line[k] ?? 0) + (x[id + c] ?? 0) * w;
      }
    }
    at = row;
  };
  return (row, col, into) => {
    if (row !== at) blend(row);
    const j = closed ? Math.floor(col) : Math.min(cols - 2, Math.max(0, Math.floor(col)));
    weigh(col - j, wc);
    let a = 0, b = 0, c = 0;
    for (let v = 0; v < 4; v++) {
      const w = wc[v] ?? 0;
      if (w === 0) continue;
      const q = j + v - 1, k = (closed ? ((q % cols) + cols) % cols : Math.min(cols - 1, Math.max(0, q))) * 3;
      a += (line[k] ?? 0) * w;
      b += (line[k + 1] ?? 0) * w;
      c += (line[k + 2] ?? 0) * w;
    }
    into[0] = a;
    into[1] = b;
    into[2] = c;
  };
}

/** Adds the strips' sheet and meshes. `trim` adds whatever else the garment has: bands, buttons, turned hems. */
export function finish(g: Garment, x: Float64Array, slot: number, layer: number, pieces: readonly Piece[], trim?: (out: MeshBuilder, step: number, n: Float64Array, cut: Float64Array) => void): Part {
  const sheet = new Sheet(), n = facingsOf(g, x), cut = g.shape();
  const place = new Float64Array(3), open = skies(x, n, pieces);
  for (const { strip, rect, paint } of pieces) {
    const cutAt = sampler(strip, cut, false), facing = sampler(strip, n), openAt = sampler(strip, open);
    sheet.bake(rect, {
      rows: strip.rows - 1, cols: strip.closed ? strip.cols : strip.cols - 1, closed: strip.closed, flip: strip.flip, ...(strip.lie === undefined ? {} : { lie: strip.lie }), at: sampler(strip, x), facing: (r, c, into) => {
        facing(r, c, into);
        const l = Math.hypot(into[0] ?? 0, into[1] ?? 0, into[2] ?? 0) || 1;
        for (let k = 0; k < 3; k++) into[k] = (into[k] ?? 0) / l;
      },
      open: (r, c) => {
        openAt(r, c, place);
        return Math.min(1, place[0] ?? 1);
      },
      ...(paint === undefined ? {} : {
        printed: true,
        paint: (r: number, c: number, _p: Float64Array, into: Paint) => {
          cutAt(r, c, place);
          paint(r, c, [place[0] ?? 0, place[1] ?? 0, place[2] ?? 0], into);
        },
      }),
    }, 0);
  }
  const read = (from: Float64Array, id: number): V3 => [from[id * 3] ?? 0, from[id * 3 + 1] ?? 0, from[id * 3 + 2] ?? 0];
  const meshes = [1, 2, 4].map((step) => {
    const out = new MeshBuilder();
    for (const { strip, rect, hold, skip } of pieces)
      addGrid(out, {
        rows: strip.rows, cols: strip.cols, closed: strip.closed, flip: strip.flip, slot, sheet: layer, rect, ...(strip.lie === undefined ? {} : { lie: strip.lie }),
        position: (i, j) => read(x, idAt(strip, i, j)), normal: (i, j) => read(n, idAt(strip, i, j)),
        // Bones are chosen where the garment was cut, so a fold and its neighbours move together.
        hold: (i, j) => hold(read(cut, idAt(strip, i, j))),
        shade: () => 1,
        ...(skip === undefined ? {} : { skip }),
      }, step);
    trim?.(out, step, n, cut);
    return out.done();
  });
  return { sheet, meshes };
}

/** Sky left at every point (kept in the first of its three numbers): what the body takes, and what the point's own fold takes. */
function skies(x: Float64Array, n: Float64Array, pieces: readonly Piece[]): Float64Array {
  const out = new Float64Array(x.length).fill(1);
  const read = (from: Float64Array, id: number): V3 => [from[id * 3] ?? 0, from[id * 3 + 1] ?? 0, from[id * 3 + 2] ?? 0];
  for (const { strip: s, shade } of pieces)
    for (let i = 0; i < s.rows; i++)
      for (let j = 0; j < s.cols; j++) {
        const id = idAt(s, i, j), p = read(x, id), f = read(n, id);
        let open = shade?.(p, f) ?? 1;
        for (const [reach, share] of [[1, 2], [3, 2.4]] as const) {
          let deep = 0, span = 0;
          for (const [di, dj] of [[reach, 0], [0, reach], [reach, reach], [reach, -reach]] as const) {
            const near = (k: number): V3 => read(x, idAt(s, Math.min(s.rows - 1, Math.max(0, i + di * k)), s.closed ? j + dj * k : Math.min(s.cols - 1, Math.max(0, j + dj * k))));
            const a = near(1), b = near(-1);
            deep += ((a[0] + b[0]) / 2 - p[0]) * f[0] + ((a[1] + b[1]) / 2 - p[1]) * f[1] + ((a[2] + b[2]) / 2 - p[2]) * f[2];
            span += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2;
          }
          // A valley whose sides climb at this slope sees the cosine of it.
          if (deep > 0) open /= Math.sqrt(1 + (share * (deep / (span + 1e-6))) ** 2);
        }
        out[id * 3] = Math.min(out[id * 3] ?? 1, open);
      }
  // Even them out: the sky a point sees changes slowly over cloth.
  for (let round = 0; round < 3; round++)
    for (const { strip: s } of pieces) {
      const was = Float64Array.from(s.ids, (id) => out[id * 3] ?? 1), get = (i: number, j: number): number => was[Math.min(s.rows - 1, Math.max(0, i)) * s.cols + (s.closed ? (j + s.cols) % s.cols : Math.min(s.cols - 1, Math.max(0, j)))] ?? 1;
      for (let i = 0; i < s.rows; i++) for (let j = 0; j < s.cols; j++) out[idAt(s, i, j) * 3] = 0.36 * get(i, j) + 0.16 * (get(i - 1, j) + get(i + 1, j) + get(i, j - 1) + get(i, j + 1));
    }
  return out;
}

/** Share of the sky left at a point of cloth by the body beside it: arms, the other leg, the chest over the belly. */
export function skyLeft(solids: readonly { hit(x: number, y: number, z: number, into: { d: number; nx: number; ny: number; nz: number }): { d: number } }[], p: V3, n: V3): number {
  const into = { d: 0, nx: 0, ny: 0, nz: 0 };
  let lost = 0;
  for (const [far, share] of [[0.03, 0.4], [0.08, 0.38], [0.18, 0.3]] as const) {
    let near: number = far;
    for (const s of solids) near = Math.min(near, Math.max(0, s.hit(p[0] + n[0] * far, p[1] + n[1] * far, p[2] + n[2] * far, into).d));
    lost += share * (1 - near / far);
  }
  // Straight down sees only the floor.
  return Math.max(0.4, 1 - lost) * (1 - 0.18 * Math.max(0, -n[1]));
}
