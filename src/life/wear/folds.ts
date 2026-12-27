/**
 * Folds. The cloth solver (./cloth.ts) settles a garment over the body with points a finger's breadth apart, too few for the folds that tell cloth from rubber. This lays them on what has settled.
 * Where a garment has more cloth than the place it lies on, the spare goes up into folds that run across the direction it is too long in. How far apart they stand is the cloth's own, unevenly; how steep they are says the spare:
 * a slope is longer than its foot, (1 + spare)² = 1 + slope². So uneven noise as wide as the cloth's folds is combed along them until its lumps have run together into ridges that branch and die out, and is then raised to that slope.
 * It is done twice: wide folds on the garment's own points, which its outline shows, and narrow ones on points twice as close, which only the sheet can hold.
 */
import { valueNoise } from '../../model/lib/organic.js';
import type { V3 } from '../rig/skeleton.js';
import { facingsOf } from './finish.js';
import { idAt } from './pattern.js';
import type { Garment, Strip } from './pattern.js';

/** How much too long the cloth is at one place, and what holds its folds down. */
export class Spare {
  /** The share by direction `d` is d · M · d: xx, yy, zz, xy, xz, yz. */
  readonly m = new Float64Array(6);
  /** Metres a wide fold rises over the settled cloth and sinks under it, and how much of both a narrow one does. */
  high = 0.006;
  low = 0.003;
  narrow = 0.4;

  clear(): void {
    this.m.fill(0);
    this.high = 0.006;
    this.low = 0.003;
    this.narrow = 0.4;
  }

  /** Too long by `share` along the direction x, y, z, whatever its length: folds run across it. */
  along(share: number, x: number, y: number, z: number): void {
    const l2 = x * x + y * y + z * z, { m } = this;
    if (share <= 0 || l2 < 1e-12) return;
    const k = share / l2;
    m[0] = (m[0] ?? 0) + k * x * x;
    m[1] = (m[1] ?? 0) + k * y * y;
    m[2] = (m[2] ?? 0) + k * z * z;
    m[3] = (m[3] ?? 0) + 2 * k * x * y;
    m[4] = (m[4] ?? 0) + 2 * k * x * z;
    m[5] = (m[5] ?? 0) + 2 * k * y * z;
  }
}

/** Writes what is spare at a place of the settled garment that faces `n`. */
export type Plan = (p: V3, n: V3, into: Spare) => void;

export interface Folding {
  readonly plan: Plan;
  readonly seed: number;
  /** Metres from one wide fold to the next, about, and from one narrow one to the next. */
  readonly wide: number;
  readonly fine: number;
  /** 0: ridges as sharp as the spare makes them, for a thin jersey; 1: round ones, for canvas. */
  readonly stiff: number;
}

/** A folded garment: the cloth as it had settled, which its sheet starts from, and at a strip's row and column, whole or broken, the metres its folds stand over that and the share of sky they leave there. */
export interface Folds {
  readonly settled: Float64Array;
  readonly relief: (strip: Strip) => (row: number, col: number) => number;
  readonly sky: (strip: Strip) => (row: number, col: number) => number;
}

/** Half-way points of a garment's strips. Two strips that share points share what lies between them. */
interface Fine {
  readonly count: number;
  /** For each strip, twice as many rows and columns. */
  readonly grids: readonly { readonly ids: Int32Array; readonly rows: number; readonly cols: number }[];
}

function halved(g: Garment): Fine {
  const between = new Map<number, number>();
  let count = g.count;
  const middle = (a: number, b: number): number => {
    const key = a < b ? a * 65536 + b : b * 65536 + a, had = between.get(key);
    if (had !== undefined) return had;
    between.set(key, count);
    return count++;
  };
  const grids = g.strips.map((s) => {
    const rows = (s.rows - 1) * 2 + 1, cols = s.closed ? s.cols * 2 : (s.cols - 1) * 2 + 1, ids = new Int32Array(rows * cols);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const r = i >> 1, c = j >> 1, a = idAt(s, r, c);
        ids[i * cols + j] = i % 2 === 0 ? (j % 2 === 0 ? a : middle(a, idAt(s, r, c + 1))) : j % 2 === 0 ? middle(a, idAt(s, r + 1, c)) : count++;
      }
    return { ids, rows, cols };
  });
  return { count, grids };
}

/** Raises the folds on `x` in place. Points this far apart hold the outline of a fold and not its slopes, so the sheet gets every height. */
export function fold(g: Garment, x: Float64Array, f: Folding): Folds {
  const n = facingsOf(g, x), fine = halved(g), settled = x.slice();
  // The settled cloth between its points: straight lines do, since only lengths and places are asked of it.
  const p = new Float64Array(fine.count * 3), face = new Float64Array(fine.count * 3);
  p.set(x);
  face.set(n);
  g.strips.forEach((s, k) => {
    const grid = fine.grids[k];
    if (grid === undefined) return;
    const { ids, rows, cols } = grid;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        if (i % 2 === 0 && j % 2 === 0) continue;
        const id = ids[i * cols + j] ?? 0, a = idAt(s, i >> 1, j >> 1), b = idAt(s, (i + 1) >> 1, (j + 1) >> 1);
        for (let c = 0; c < 3; c++) {
          p[id * 3 + c] = ((x[a * 3 + c] ?? 0) + (x[b * 3 + c] ?? 0)) / 2;
          face[id * 3 + c] = ((n[a * 3 + c] ?? 0) + (n[b * 3 + c] ?? 0)) / 2;
        }
      }
  });
  const spare = new Spare(), share = new Float64Array(fine.count * 6), high = new Float64Array(fine.count), low = new Float64Array(fine.count), narrow = new Float64Array(fine.count);
  const place: [number, number, number] = [0, 0, 0], way: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < fine.count; i++) {
    for (let c = 0; c < 3; c++) {
      place[c] = p[i * 3 + c] ?? 0;
      way[c] = face[i * 3 + c] ?? 0;
    }
    spare.clear();
    f.plan(place, way, spare);
    share.set(spare.m, i * 6);
    high[i] = spare.high;
    low[i] = spare.low;
    narrow[i] = spare.narrow;
  }
  const noise = (i: number, long: number, salt: number): number => {
    const s = 2.2 / long, a = p[i * 3] ?? 0, b = p[i * 3 + 1] ?? 0, c = p[i * 3 + 2] ?? 0;
    return valueNoise(a * s, b * s, c * s, f.seed * 16 + salt) * 2 - 1 + 0.5 * (valueNoise(a * s * 2.1, b * s * 2.1, c * s * 2.1, f.seed * 16 + salt + 1) * 2 - 1);
  };
  // Wide folds, on the garment's own points.
  const evenWide = comb(g.strips, g.count, p, share, (i) => noise(i, f.wide, 3), 60), wide = evenWide.slice();
  raise(wide, share, high, low, f.wide, WIDE, f.stiff);
  // What the sheet is told at each point: all the spare, and how far the folds may rise and sink.
  const told = new Float64Array(fine.count * 4);
  for (let i = 0; i < fine.count; i++) told.set([(share[i * 6] ?? 0) + (share[i * 6 + 1] ?? 0) + (share[i * 6 + 2] ?? 0), high[i] ?? 0, low[i] ?? 0, narrow[i] ?? 0], i * 4);
  // Narrow ones between and across them.
  for (let i = 0; i < fine.count; i++) {
    high[i] = (high[i] ?? 0) * (narrow[i] ?? 0);
    low[i] = (low[i] ?? 0) * (narrow[i] ?? 0);
  }
  const grids = fine.grids.map((grid, k) => ({ ...grid, closed: g.strips[k]?.closed ?? false }));
  const evenSmall = comb(grids, fine.count, p, share, (i) => noise(i, f.fine, 7), 50), small = evenSmall.slice();
  raise(small, share, high, low, f.fine, FINE, f.stiff);
  for (let i = 0; i < g.count; i++) {
    const h = (wide[i] ?? 0) + (small[i] ?? 0);
    for (let c = 0; c < 3; c++) x[i * 3 + c] = (x[i * 3 + c] ?? 0) + (n[i * 3 + c] ?? 0) * h;
  }
  const relief = (strip: Strip): ((row: number, col: number) => number) => {
    const k = g.strips.findIndex((s) => s.ids === strip.ids), grid = fine.grids[k];
    if (grid === undefined) return () => 0;
    // The even heights are smooth between the points and are raised at each place of the sheet, so that a crease in thin cloth is as sharp there as the sheet can hold, and not as wide as the points stand apart.
    const { ids, rows, cols } = grid, narrows = reader(rows, cols, strip.closed, (i, j) => evenSmall[ids[i * cols + j] ?? 0] ?? 0), wides = reader(strip.rows, strip.cols, strip.closed, (i, j) => evenWide[strip.ids[i * strip.cols + j] ?? 0] ?? 0);
    const all = slowly(told, ids, rows, cols, strip.closed), at = new Float64Array(4);
    return (row, col) => {
      all(row * 2, col * 2, at);
      const [spares = 0, up = 0, under = 0, part = 0] = at;
      return lift(narrows(row * 2, col * 2), spares, up * part, under * part, f.fine, FINE, f.stiff) + lift(wides(row, col), spares, up, under, f.wide, WIDE, f.stiff);
    };
  };
  // The sky is judged on all strips at once, so that no join shows.
  const height = new Float64Array(fine.count);
  g.strips.forEach((s, k) => {
    const grid = grids[k], at = reader(s.rows, s.cols, s.closed, (i, j) => wide[s.ids[i * s.cols + j] ?? 0] ?? 0);
    if (grid !== undefined) for (let i = 0; i < grid.rows; i++) for (let j = 0; j < grid.cols; j++) {
      const id = grid.ids[i * grid.cols + j] ?? 0;
      height[id] = (small[id] ?? 0) + at(i / 2, j / 2);
    }
  });
  const open = hollow(grids, height);
  const sky = (strip: Strip): ((row: number, col: number) => number) => {
    const grid = fine.grids[g.strips.findIndex((s) => s.ids === strip.ids)];
    if (grid === undefined) return () => 1;
    const at = reader(grid.rows, grid.cols, strip.closed, (i, j) => open[grid.ids[i * grid.cols + j] ?? 0] ?? 1);
    return (row, col) => at(row * 2, col * 2);
  };
  return { settled, relief, sky };
}

/** Reads a grid between its points: a curve through four each way. Past an edge it runs straight on, so that a fold keeps its slope where one strip meets the next. */
function reader(rows: number, cols: number, closed: boolean, get: (i: number, j: number) => number): (row: number, col: number) => number {
  const line = new Float64Array(cols), w = new Float64Array(4);
  let at = NaN;
  const weigh = (t: number): void => {
    const t2 = t * t, t3 = t2 * t;
    w[0] = (-t3 + 2 * t2 - t) / 2;
    w[1] = (3 * t3 - 5 * t2 + 2) / 2;
    w[2] = (-3 * t3 + 4 * t2 + t) / 2;
    w[3] = (t3 - t2) / 2;
  };
  return (row, col) => {
    if (row !== at) {
      const i = Math.min(rows - 2, Math.max(0, Math.floor(row)));
      weigh(row - i);
      for (let j = 0; j < cols; j++) {
        const b = get(i, j), c = get(i + 1, j), a = i > 0 ? get(i - 1, j) : 2 * b - c, d = i + 2 < rows ? get(i + 2, j) : 2 * c - b;
        line[j] = (w[0] ?? 0) * a + (w[1] ?? 0) * b + (w[2] ?? 0) * c + (w[3] ?? 0) * d;
      }
      at = row;
    }
    const j = closed ? Math.floor(col) : Math.min(cols - 2, Math.max(0, Math.floor(col)));
    weigh(col - j);
    let v = 0;
    for (let u = 0; u < 4; u++) {
      const q = j + u - 1;
      v += (w[u] ?? 0) * (line[closed ? ((q % cols) + cols) % cols : Math.min(cols - 1, Math.max(0, q))] ?? 0);
    }
    return v;
  };
}

/** Reads four slowly changing numbers at once on straight lines between the points of a grid. */
function slowly(v: Float64Array, ids: Int32Array, rows: number, cols: number, closed: boolean): (row: number, col: number, into: Float64Array) => void {
  return (row, col, into) => {
    const i = Math.min(rows - 2, Math.max(0, Math.floor(row))), j = closed ? Math.floor(col) : Math.min(cols - 2, Math.max(0, Math.floor(col))), u = Math.min(1, Math.max(0, row - i)), w = Math.min(1, Math.max(0, col - j));
    const left = closed ? ((j % cols) + cols) % cols : j, right = closed ? (left + 1) % cols : left + 1;
    const a = (ids[i * cols + left] ?? 0) * 4, b = (ids[i * cols + right] ?? 0) * 4, c = (ids[(i + 1) * cols + left] ?? 0) * 4, d = (ids[(i + 1) * cols + right] ?? 0) * 4;
    for (let k = 0; k < 4; k++) into[k] = (1 - u) * ((1 - w) * (v[a + k] ?? 0) + w * (v[b + k] ?? 0)) + u * ((1 - w) * (v[c + k] ?? 0) + w * (v[d + k] ?? 0));
  };
}

/** The share of sky left where folds stand higher round a place than it does: against its near neighbourhood, a finger wide, and a hand's. A groove as deep as `d` against its half width sees 1 / √(1 + d²) of the sky. */
function hollow(grids: readonly Grid[], height: Float64Array): Float64Array {
  const open = new Float64Array(height.length).fill(1), round = height.slice();
  let done = 0;
  for (const [rounds, reach] of [[3, 0.011], [14, 0.026]] as const) {
    for (; done < rounds; done++) for (const { ids, rows, cols, closed } of grids) {
      const was = Float64Array.from(ids, (id) => round[id] ?? 0), get = (i: number, j: number): number => was[Math.min(rows - 1, Math.max(0, i)) * cols + (closed ? (j + cols) % cols : Math.min(cols - 1, Math.max(0, j)))] ?? 0;
      // Edges belong to two strips and are moved by both, half as far by each.
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const id = ids[i * cols + j] ?? 0, mean = 0.2 * (get(i, j) + get(i - 1, j) + get(i + 1, j) + get(i, j - 1) + get(i, j + 1));
        round[id] = i === 0 || i === rows - 1 ? 0.5 * ((round[id] ?? 0) + mean) : mean;
      }
    }
    for (let i = 0; i < open.length; i++) {
      const deep = 2.6 * Math.max(0, (round[i] ?? 0) - (height[i] ?? 0)) / reach;
      open[i] = (open[i] ?? 1) / Math.sqrt(1 + deep * deep);
    }
  }
  return open;
}

interface Grid { readonly ids: Int32Array; readonly rows: number; readonly cols: number; readonly closed: boolean }

/** Uneven lumps run together along the folds: neighbours that lie along a fold share their heights, and those across it do not. The outcome has a mean of 0 and a spread of 1 all over. */
function comb(grids: readonly Grid[], count: number, p: Float64Array, share: Float64Array, lumps: (i: number) => number, rounds: number): Float64Array {
  const h = new Float64Array(count), pairs: number[] = [], along: number[] = [];
  for (let i = 0; i < count; i++) h[i] = lumps(i);
  const pair = (a: number, b: number): void => {
    const x = (p[b * 3] ?? 0) - (p[a * 3] ?? 0), y = (p[b * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0), z = (p[b * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0), l2 = x * x + y * y + z * z;
    if (a === b || l2 < 1e-12) return;
    const m = (k: number): number => (share[a * 6 + k] ?? 0) + (share[b * 6 + k] ?? 0), all = m(0) + m(1) + m(2);
    const across = all < 1e-5 ? 0.5 : (m(0) * x * x + m(1) * y * y + m(2) * z * z + m(3) * x * y + m(4) * x * z + m(5) * y * z) / (l2 * all);
    pairs.push(a, b);
    along.push(0.5 * Math.max(0, 1 - across) ** 5);
  };
  for (const { ids, rows, cols, closed } of grids) {
    const id = (i: number, j: number): number => ids[i * cols + (closed ? j % cols : j)] ?? 0, last = closed ? cols : cols - 1;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const at = id(i, j), right = j + 1 <= last, down = i + 1 < rows;
        if (right) pair(at, id(i, j + 1));
        if (down) pair(at, id(i + 1, j));
        if (right && down) {
          pair(at, id(i + 1, j + 1));
          pair(id(i, j + 1), id(i + 1, j));
        }
      }
  }
  const links = Int32Array.from(pairs), weight = Float64Array.from(along);
  const share2 = (v: Float64Array, times: number, even?: number): void => {
    for (let r = 0; r < times; r++) {
      const by = r % 2 === 1 ? -1 : 1;
      for (let q = 0, l = by < 0 ? weight.length - 1 : 0; q < weight.length; q++, l += by) {
        const a = links[l * 2] ?? 0, b = links[l * 2 + 1] ?? 0, x = v[a] ?? 0, y = v[b] ?? 0;
        const give = (even ?? weight[l] ?? 0) * (y - x);
        v[a] = x + give;
        v[b] = y - give;
      }
    }
  };
  share2(h, rounds);
  // Where folds were combed long they came out low: each place is measured against its neighbourhood.
  const mean = h.slice(), square = h.map((v) => v * v);
  share2(mean, 24, 0.25);
  share2(square, 24, 0.25);
  const even = h.map((v, i) => (v - (mean[i] ?? 0)) / Math.sqrt(Math.max(1e-9, (square[i] ?? 0) - (mean[i] ?? 0) ** 2)));
  // A fold that runs aslant across the grid would climb it in steps, and a sharp crest shows them.
  share2(even, 2, 0.16);
  return even;
}

/** How much of the spare goes into the wide folds and into the narrow ones. */
const WIDE = 0.65, FINE = 0.5;

/** From an even height to metres. Thin cloth breaks into ridges, where the even heights go through 0: its slopes run straight up to them; thick cloth rolls over. `part` of the spare goes into these folds, `long` metres apart. */
function lift(v: number, spares: number, up: number, under: number, long: number, part: number, stiff: number): number {
  const spare = part * Math.max(0, spares), slope = Math.sqrt(spare * (2 + spare));
  // A slope runs from foot to crest in half the way between two folds; the spread of an even slope's heights is 0.58 of the crest's.
  const rise = 0.25 * long * slope * 0.58 * (stiff * v + ((1 - stiff) * (0.8 - Math.abs(v))) / 0.6);
  // Between its folds cloth lies on what is under it, and a ridge that would stand too high leans over.
  return rise > 0 ? (up < 1e-6 ? 0 : up * Math.tanh(rise / up)) : under < 1e-6 ? 0 : -under * Math.tanh(-rise / under);
}

function raise(h: Float64Array, share: Float64Array, high: Float64Array, low: Float64Array, long: number, part: number, stiff: number): void {
  for (let i = 0; i < h.length; i++) {
    h[i] = lift(h[i] ?? 0, (share[i * 6] ?? 0) + (share[i * 6 + 1] ?? 0) + (share[i * 6 + 2] ?? 0), high[i] ?? 0, low[i] ?? 0, long, part, stiff);
  }
}
