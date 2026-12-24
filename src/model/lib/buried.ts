/** Which places of a form are inside another of its parts, where no one can see them: a leg
 * in its drapery, an arm's end in the shoulder, the end of a moulding in the wall. Exact, for the
 * closed shells the parts are, and in plain sums, so that it comes out the same in Node and every
 * browser. */
import type { Surface } from './thin.js';

/** About how many cells the points are sorted into: at least, and for each point; and how much finer they are up a column, which is read in one go, than across. */
const LEAST = 600, EACH = 6, TALL = 5;

/** The box round some points: its lowest corner and its sides. */
function boundsOf(points: Float32Array): { low: Float64Array; span: Float64Array } {
  const low = new Float64Array(3).fill(Infinity), high = new Float64Array(3).fill(-Infinity);
  for (let i = 0, j = 0; i < points.length; i++, j = j === 2 ? 0 : j + 1) {
    const v = points[i] ?? 0;
    if (v < (low[j] ?? 0)) low[j] = v;
    if (v > (high[j] ?? 0)) high[j] = v;
  }
  return { low, span: high.map((v, j) => v - (low[j] ?? 0) + 1e-6) };
}

/** Points sorted into cells as seen along an axis: in columns across it one way and, in each, in rows the other way. */
interface Sorted {
  /** Where each cell's points start. */
  readonly first: Uint16Array | Uint32Array;
  /** Three numbers a point: across, up and along. */
  readonly point: Float32Array;
  /** Which of the given points it is. */
  readonly name: Uint32Array;
  readonly columns: number;
  readonly rows: number;
  /** Columns and rows in a metre, and where they start. */
  readonly wide: number;
  readonly fine: number;
  readonly lowU: number;
  readonly lowV: number;
}

function sorted(points: Float32Array, u: number, v: number, w: number, low: Float64Array, span: Float64Array): Sorted {
  const count = points.length / 3, spanU = span[u] ?? 0, spanV = span[v] ?? 0, lowU = low[u] ?? 0, lowV = low[v] ?? 0;
  const across = Math.sqrt(spanU * spanV), scale = Math.sqrt(Math.max(LEAST, EACH * count) / TALL) / across;
  const wide = scale, fine = scale * TALL, columns = Math.floor(spanU * wide) + 1, rows = Math.floor(spanV * fine) + 1;
  const first = count < 65536 ? new Uint16Array(columns * rows + 2) : new Uint32Array(columns * rows + 2), cell = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    const k = cell[i] = Math.floor(((points[3 * i + u] ?? 0) - lowU) * wide) * rows + Math.floor(((points[3 * i + v] ?? 0) - lowV) * fine) + 2;
    first[k] = (first[k] ?? 0) + 1;
  }
  for (let k = 1; k <= columns * rows; k++) first[k + 1] = (first[k + 1] ?? 0) + (first[k] ?? 0);
  const point = new Float32Array(3 * count), name = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    const k = (cell[i] ?? 0) - 1, q = first[k] ?? 0;
    first[k] = q + 1;
    name[q] = i;
    point[3 * q] = points[3 * i + u] ?? 0;
    point[3 * q + 1] = points[3 * i + v] ?? 0;
    point[3 * q + 2] = points[3 * i + w] ?? 0;
  }
  return { first, point, name, columns, rows, wide, fine, lowU, lowV };
}

/** For each of the points, in the order of their cells: how many more shells are left than entered on the line up from it. */
function crossings(cells: Sorted, { position: p, index }: Surface, u: number, v: number, w: number, out: 1 | -1): Int8Array {
  const { first, point, columns, rows, wide, fine, lowU, lowV } = cells, over = new Int8Array(point.length / 3);
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * (index[t] ?? 0), au = p[a + u] ?? 0, av = p[a + v] ?? 0, aw = p[a + w] ?? 0;
    let b = 3 * (index[t + 1] ?? 0), c = 3 * (index[t + 2] ?? 0);
    let eu = (p[b + u] ?? 0) - au, ev = (p[b + v] ?? 0) - av, fu = (p[c + u] ?? 0) - au, fv = (p[c + v] ?? 0) - av, area = eu * fv - ev * fu, leaving = out;
    if (area === 0) continue;
    // One that looks back along the line is turned round, so that the tests below are the same for both.
    if (area < 0) {
      const d = b, du = eu, dv = ev;
      b = c;
      c = d;
      eu = fu;
      ev = fv;
      fu = du;
      fv = dv;
      area = -area;
      leaving = out === 1 ? -1 : 1;
    }
    const r0 = Math.max(0, Math.floor((av + Math.min(0, ev, fv) - lowV) * fine)), r1 = Math.min(rows - 1, Math.floor((av + Math.max(0, ev, fv) - lowV) * fine));
    if (r0 > r1) continue;
    const k0 = Math.max(0, Math.floor((au + Math.min(0, eu, fu) - lowU) * wide)), k1 = Math.min(columns - 1, Math.floor((au + Math.max(0, eu, fu) - lowU) * wide));
    const bw = (p[b + w] ?? 0) - aw, cw = (p[c + w] ?? 0) - aw, top = aw + Math.max(0, bw, cw);
    for (let k = k0 * rows, last = k1 * rows; k <= last; k += rows) {
      for (let q = first[k + r0] ?? 0, end = first[k + r1 + 1] ?? 0; q < end; q++) {
        const h = point[3 * q + 2] ?? 0;
        if (h >= top) continue;
        const du = (point[3 * q] ?? 0) - au, dv = (point[3 * q + 1] ?? 0) - av, g = du * fv - dv * fu;
        if (g < 0) continue;
        const s = eu * dv - ev * du;
        if (s < 0 || g + s > area) continue;
        if (g * bw + s * cw > (h - aw) * area) over[q] = (over[q] ?? 0) + leaving;
      }
    }
  }
  return over;
}

/** Which `points` are inside the mesh, a 1 for each: more shells are left than entered on a
 * straight line from it, along the axis the points spread least in: there the fewest lie behind
 * one another. */
export function inside(points: Float32Array, mesh: Surface): Uint8Array {
  const { low, span } = boundsOf(points);
  const least = Math.min(...span), w = span[1] === least ? 1 : span[2] === least ? 2 : 0;
  // The long way up the columns, which are read in one go.
  const i = (w + 1) % 3, j = (w + 2) % 3, flip = (span[i] ?? 0) > (span[j] ?? 0), [u, v] = flip ? [j, i] : [i, j];
  const cells = sorted(points, u, v, w, low, span), over = crossings(cells, mesh, u, v, w, flip ? -1 : 1);
  const under = new Uint8Array(over.length);
  for (let q = 0; q < under.length; q++) if ((over[q] ?? 0) > 0) under[cells.name[q] ?? 0] = 1;
  return under;
}

/** What each place is like: 1 inside another part, for a point `depth` metres out from the
 * surface there is; 2 on a part so thin that a point `through` metres in, times the place's
 * `near`, is out again on its other side; 0 for all others. It does not look for thin parts
 * where that is under `stout`. `place` is the first vertex at each vertex's place, and has
 * the answer. */
export function buried(mesh: Surface, place: Uint32Array, depth: number, through: number, near?: Float32Array, stout = 0): Uint8Array {
  const { position: p, normal: n } = mesh, count = place.length;
  // Out along the sum of the normals there, which points away from both sides of a hard edge,
  // and a little aside, so that no line runs along an edge of a square grid.
  const out = new Float32Array(3 * count), name = new Uint32Array(count);
  let places = 0;
  for (let i = 0; i < count; i++) {
    const q = 3 * (place[i] ?? 0);
    for (let j = 0; j < 3; j++) out[q + j] = (out[q + j] ?? 0) + (n[3 * i + j] ?? 0);
    if (place[i] === i) name[places++] = i;
  }
  const points = new Float32Array(6 * places), second = new Int32Array(places).fill(-1);
  let size = places;
  for (let k = 0; k < places; k++) {
    const i = name[k] ?? 0, x = out[3 * i] ?? 0, y = out[3 * i + 1] ?? 0, z = out[3 * i + 2] ?? 0;
    const s = 1 / Math.sqrt(x * x + y * y + z * z + 1e-12), t = through * (near?.[i] ?? 1);
    const q = t < stout ? -1 : second[k] = size++;
    for (let j = 0; j < 3; j++) {
      const way = s * (j === 0 ? x : j === 1 ? y : z), at = p[3 * i + j] ?? 0, aside = .0071 + .0053 * j;
      points[3 * k + j] = at + depth * (way + aside);
      if (q >= 0) points[3 * q + j] = at - t * (way + aside);
    }
  }
  const found = inside(points.subarray(0, 3 * size), mesh), like = new Uint8Array(count);
  for (let k = 0; k < places; k++) like[name[k] ?? 0] = found[k] ? 1 : (second[k] ?? -1) < 0 || found[second[k] ?? 0] ? 0 : 2;
  return like;
}
