/**
 * A garment as strips of cloth: grids of points, some closed into tubes, that share the points along their joins.
 * A coarse garment, every fourth point, settles first and the finer ones start from it, so folds find their place in few steps.
 */
import { Cloth } from './cloth.js';
import type { Settling, Solid } from './cloth.js';

export interface Strip {
  /** Points down and across. A closed strip's last column joins its first. */
  readonly rows: number;
  readonly cols: number;
  readonly closed: boolean;
  /** `rows` times `cols` point numbers. */
  readonly ids: Int32Array;
  /** The columns run the other way round, seen from outside. */
  readonly flip: boolean;
  /** Share of the fabric's stiffness against folding: a hem or a waistband is stiffer than the cloth. */
  readonly stiffer?: (row: number, col: number) => number;
  /** Where its columns lie across its sheet, when some are much wider than others. */
  readonly lie?: Float64Array;
}

export class Garment {
  private readonly points: number[] = [];
  readonly strips: Strip[] = [];

  get count(): number {
    return this.points.length / 3;
  }

  point(p: readonly [number, number, number]): number {
    this.points.push(p[0], p[1], p[2]);
    return this.count - 1;
  }

  /** Lays a strip; `at` gives a new place or the number of a point that is there already. */
  strip(rows: number, cols: number, closed: boolean, at: (row: number, col: number) => readonly [number, number, number] | number, more: { flip?: boolean; stiffer?: (row: number, col: number) => number } = {}): Strip {
    const ids = new Int32Array(rows * cols);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const p = at(i, j);
        ids[i * cols + j] = typeof p === 'number' ? p : this.point(p);
      }
    const s: Strip = { rows, cols, closed, ids, flip: more.flip ?? false, ...(more.stiffer === undefined ? {} : { stiffer: more.stiffer }) };
    this.strips.push(s);
    return s;
  }

  /** The garment as cut, before it hangs. */
  shape(): Float64Array {
    return new Float64Array(this.points);
  }
}

/** A strip whose wide columns get more of its sheet, though less than their full share, for the narrow ones are where the fine work is. Four columns at a time are alike, so that the coarser meshes agree. */
export function shared(g: Garment, s: Strip): Strip {
  const cut = g.shape(), cols = s.closed ? s.cols : s.cols - 1, wide = new Float64Array(cols);
  for (let i = 0; i < s.rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = idAt(s, i, j) * 3, b = idAt(s, i, j + 1) * 3, k = j - (j % 4);
      wide[k] = (wide[k] ?? 0) + Math.hypot((cut[a] ?? 0) - (cut[b] ?? 0), (cut[a + 1] ?? 0) - (cut[b + 1] ?? 0), (cut[a + 2] ?? 0) - (cut[b + 2] ?? 0));
    }
  const lie = new Float64Array(cols + 1);
  for (let j = 0; j < cols; j++) lie[j + 1] = (lie[j] ?? 0) + (wide[j - (j % 4)] ?? 0) ** 0.8;
  const all = lie[cols] ?? 1;
  return { ...s, lie: lie.map((v) => v / all) };
}

export const idAt = (s: Strip, row: number, col: number): number => s.ids[row * s.cols + (s.closed ? ((col % s.cols) + s.cols) % s.cols : col)] ?? 0;

export interface Fabric {
  /** Shares of the error corrected per round: along the threads, across the weave, and against folding. */
  readonly stretch: number;
  readonly shear: number;
  readonly bend: number;
}

export interface Hang {
  readonly fabric: Fabric;
  readonly solidsOf: (point: number) => readonly Solid[];
  /** 0 holds a point where it is cut. */
  readonly weight: (point: number) => number;
  /** One settling for each grid: every fourth point, every second, every one. */
  readonly passes: readonly (Settling | undefined)[];
  /** Metres each point starts off its cut, so that no garment falls evenly. */
  readonly stir: (point: number, axis: number) => number;
  /** Share by which worn cloth has stretched or shrunk at a place: old creases that come back when it hangs. */
  readonly worn: (x: number, y: number, z: number) => number;
}

/** Lets a garment hang: returns three numbers a point. */
export function hang(g: Garment, h: Hang): Float64Array {
  const cut = g.shape(), n = g.count;
  const worn = new Float64Array(n);
  for (let i = 0; i < n; i++) worn[i] = h.worn(cut[i * 3] ?? 0, cut[i * 3 + 1] ?? 0, cut[i * 3 + 2] ?? 0);
  const length = (a: number, b: number): number =>
    Math.hypot((cut[a * 3] ?? 0) - (cut[b * 3] ?? 0), (cut[a * 3 + 1] ?? 0) - (cut[b * 3 + 1] ?? 0), (cut[a * 3 + 2] ?? 0) - (cut[b * 3 + 2] ?? 0)) * (1 + ((worn[a] ?? 0) + (worn[b] ?? 0)) / 2);
  let moved = new Float64Array(cut.length);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) moved[i * 3 + c] = h.stir(i, c) * (h.weight(i) === 0 ? 0 : 1);
  h.passes.forEach((settling, level) => {
    if (settling === undefined) return;
    const skip = 4 >> level;
    // Points of this grid, numbered afresh.
    const local = new Int32Array(n).fill(-1);
    const list: number[] = [];
    for (const s of g.strips)
      for (let i = 0; i < s.rows; i += skip)
        for (let j = 0; j < s.cols; j += skip) {
          const id = idAt(s, i, j);
          if (local[id] === -1) {
            local[id] = list.length;
            list.push(id);
          }
        }
    const x = new Float64Array(list.length * 3), weight = new Float32Array(list.length);
    list.forEach((id, k) => {
      weight[k] = h.weight(id);
      for (let c = 0; c < 3; c++) x[k * 3 + c] = (cut[id * 3 + c] ?? 0) + (moved[id * 3 + c] ?? 0);
    });
    const cloth = new Cloth(x, weight, (k) => h.solidsOf(list[k] ?? 0));
    const seen = new Set<number>();
    const join = (a: number, b: number, k: number, push = false): void => {
      const key = a < b ? a * 65536 + b : b * 65536 + a;
      if (a === b || seen.has(key)) return;
      seen.add(key);
      cloth.thread(local[a] ?? 0, local[b] ?? 0, length(a, b), k, push);
    };
    for (const s of g.strips) {
      const lastCol = s.closed ? s.cols : s.cols - 1;
      for (let i = 0; i < s.rows; i += skip)
        for (let j = 0; j < s.cols; j += skip) {
          const at = idAt(s, i, j), right = j + skip <= lastCol, down = i + skip < s.rows;
          if (right) join(at, idAt(s, i, j + skip), h.fabric.stretch);
          if (down) join(at, idAt(s, i + skip, j), h.fabric.stretch);
          if (right && down) {
            join(at, idAt(s, i + skip, j + skip), h.fabric.shear);
            join(idAt(s, i, j + skip), idAt(s, i + skip, j), h.fabric.shear);
          }
          const stiff = h.fabric.bend * (s.stiffer?.(i, j) ?? 1);
          if (j + skip * 2 <= lastCol) bend(at, idAt(s, i, j + skip), idAt(s, i, j + skip * 2), stiff);
          if (i + skip * 2 < s.rows) bend(at, idAt(s, i + skip, j), idAt(s, i + skip * 2, j), stiff);
        }
    }
    function bend(a: number, b: number, c: number, k: number): void {
      if (a === c || a === b || b === c) return;
      const key = a < c ? a * 65536 + c : c * 65536 + a;
      if (seen.has(key)) return;
      seen.add(key);
      cloth.thread(local[a] ?? 0, local[c] ?? 0, length(a, c), k, true);
    }
    cloth.settle(settling);
    const next = new Float64Array(cut.length);
    list.forEach((id, k) => {
      for (let c = 0; c < 3; c++) next[id * 3 + c] = (x[k * 3 + c] ?? 0) - (cut[id * 3 + c] ?? 0);
    });
    if (skip > 1) for (const s of g.strips) between(s, skip, next);
    moved = next;
  });
  for (let i = 0; i < moved.length; i++) moved[i] = (moved[i] ?? 0) + (cut[i] ?? 0);
  return moved;
}

/** Fills the points between a coarse grid's with the movement of the ones around them. */
function between(s: Strip, skip: number, moved: Float64Array): void {
  for (let i = 0; i < s.rows; i++)
    for (let j = 0; j < s.cols; j++) {
      if (i % skip === 0 && j % skip === 0) continue;
      const i0 = i - (i % skip), j0 = j - (j % skip), u = (i - i0) / skip, v = (j - j0) / skip;
      const i1 = Math.min(s.rows - 1, i0 + skip), j1 = s.closed ? j0 + skip : Math.min(s.cols - 1, j0 + skip);
      const a = idAt(s, i0, j0) * 3, b = idAt(s, i0, j1) * 3, c = idAt(s, i1, j0) * 3, d = idAt(s, i1, j1) * 3, at = idAt(s, i, j) * 3;
      for (let k = 0; k < 3; k++)
        moved[at + k] = ((moved[a + k] ?? 0) * (1 - v) + (moved[b + k] ?? 0) * v) * (1 - u) + ((moved[c + k] ?? 0) * (1 - v) + (moved[d + k] ?? 0) * v) * u;
    }
}
