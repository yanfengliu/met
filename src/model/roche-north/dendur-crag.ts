/**
 * Rough stone round the Temple of Dendur: split granite, torn sandstone, stones left undressed. A crag's face is a field of heights laid over a grid, with a worn rim
 * and flat sides running back to its depth, so it is closed and its silhouette is broken where the stone is. Its hollows are a little darker than its ridges, since a
 * place in a hollow sees less of the room than the light field (src/viewer/light/field.ts), whose probes stand metres apart, can tell.
 */
import { EDGE, marked, type Colour, type Look, type Plane, type Spot, type Stones } from './dendur-stones.js';

/** Smooth noise over a plane, −1 to 1, its knots one apart. */
export function lumps(seed: number): (x: number, y: number) => number {
  const knot = (i: number, j: number): number => {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const ease = (t: number): number => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const s = ease(x - i), t = ease(y - j);
    const low = knot(i, j) * (1 - s) + knot(i + 1, j) * s;
    const high = knot(i, j + 1) * (1 - s) + knot(i + 1, j + 1) * s;
    return low * (1 - t) + high * t;
  };
}

export interface Crag extends Look {
  /** Where its foot and its head run, metres up the wall, at each place along it. */
  readonly foot: (a: number) => number;
  readonly head: (a: number) => number;
  /** How far its face stands out of the wall's plane. */
  readonly rise: (a: number, y: number) => number;
  readonly depth: number;
  /** The places along it where the grid has a column, its two ends left out; or how many even cells it has. */
  readonly along: number | readonly number[];
  /** Even cells up it, between its rims; or the places of its rows, metres from its foot, or from its head where they are less than none. */
  readonly up: number | readonly number[];
  /** How round its rim is, metres. */
  readonly wear: number;
  /** Which of its sides are joints with other stones: foot, right, head, left. All torn or free if left out. */
  readonly joints?: readonly [foot: boolean, right: boolean, head: boolean, left: boolean];
  /** How far its left and its right end move along the wall with height. */
  readonly lean?: (y: number) => readonly [number, number];
  /** What its open sides are where they are sawn: their colour and kind of face. */
  readonly sawn?: { readonly tint: Colour; readonly face: number };
}

/** The grid at hand, row after row: its points, their summed normals, how far each stands out and how far its joint is. */
let spots = new Float64Array(1536);
let sums = new Float64Array(1536);
let heights = new Float64Array(512);
let edges = new Float64Array(512);
const OPEN = [false, false, false, false] as const;

/** One rough stone from `from` to `to` along `plane`. */
export function crag(b: Stones, plane: Plane, from: number, to: number, look: Crag): void {
  const { foot, head, rise, depth, wear, along, up, lean } = look;
  const [below, right, over, left] = look.joints ?? OPEN;
  const length = to - from;
  const rim = Math.min(wear, length / 4);
  const columns = [from, from + rim, ...(typeof along === 'number' ? Array.from({ length: along - 1 }, (_, k) => from + (length * (k + 1)) / along) : along), to - rim, to];
  const rows = typeof up === 'number' ? up + 3 : up.length + 2;
  const wide = columns.length, count = wide * rows;
  if (count > heights.length) {
    spots = new Float64Array(6 * count);
    sums = new Float64Array(6 * count);
    heights = new Float64Array(2 * count);
    edges = new Float64Array(2 * count);
  }
  sums.fill(0, 0, 3 * count);
  const feet = columns.map((a) => foot(a)), heads = columns.map((a) => head(a));
  for (let j = 0, p = 0; j < rows; j++) {
    for (let i = 0; i < wide; i++, p++) {
      const a = columns[i] ?? from, y0 = feet[i] ?? 0, y1 = heads[i] ?? 0;
      const lip = Math.min(wear, (y1 - y0) / 4);
      const place = typeof up === 'number' ? lip + ((y1 - y0 - 2 * lip) * (j - 1)) / up : (up[j - 1] ?? 0);
      const y = j === 0 ? y0 : j === rows - 1 ? y1 : place < 0 ? y1 + place : y0 + place;
      const outside = i === 0 || i === wide - 1 || j === 0 || j === rows - 1;
      const high = rise(a, y) - (outside ? 0.9 * wear : 0);
      let x = a;
      if (lean) {
        const ends = lean(y), s = (a - from) / length;
        x += ends[0] * (1 - s) + ends[1] * s;
      }
      const spot = plane.place(x, y, -high);
      spots[3 * p] = spot[0];
      spots[3 * p + 1] = spot[1];
      spots[3 * p + 2] = spot[2];
      heights[p] = high;
      edges[p] = Math.min(below ? y - y0 : EDGE.most, right ? to - a : EDGE.most, over ? y1 - y : EDGE.most, left ? a - from : EDGE.most);
    }
  }
  const base = b.count;
  const add = (p: number, q: number, r: number): void => {
    const i = 3 * p, j = 3 * (plane.mirror === true ? r : q), k = 3 * (plane.mirror === true ? q : r);
    const x = spots[i] ?? 0, y = spots[i + 1] ?? 0, z = spots[i + 2] ?? 0;
    const ax = (spots[j] ?? 0) - x, ay = (spots[j + 1] ?? 0) - y, az = (spots[j + 2] ?? 0) - z;
    const bx = (spots[k] ?? 0) - x, by = (spots[k + 1] ?? 0) - y, bz = (spots[k + 2] ?? 0) - z;
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (nx * nx + ny * ny + nz * nz < 1e-20) return;
    b.triangle(base + i / 3, base + j / 3, base + k / 3);
    sums[i] = (sums[i] ?? 0) + nx; sums[i + 1] = (sums[i + 1] ?? 0) + ny; sums[i + 2] = (sums[i + 2] ?? 0) + nz;
    sums[j] = (sums[j] ?? 0) + nx; sums[j + 1] = (sums[j + 1] ?? 0) + ny; sums[j + 2] = (sums[j + 2] ?? 0) + nz;
    sums[k] = (sums[k] ?? 0) + nx; sums[k + 1] = (sums[k + 1] ?? 0) + ny; sums[k + 2] = (sums[k + 2] ?? 0) + nz;
  };
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < wide - 1; i++) {
      const p = j * wide + i, q = p + 1, s = p + wide, r = s + 1;
      // The shorter diagonal in depth, so that a ridge is not sawn across.
      if (Math.abs((heights[p] ?? 0) - (heights[r] ?? 0)) < Math.abs((heights[q] ?? 0) - (heights[s] ?? 0))) {
        add(p, q, r);
        add(p, r, s);
      } else {
        add(p, q, s);
        add(q, r, s);
      }
    }
  }
  const kind = look.face ?? 0;
  const grain = look.grain ?? 0;
  const [red, green, blue] = look.tint;
  for (let j = 0, p = 0; j < rows; j++) {
    for (let i = 0; i < wide; i++, p++) {
      const h = heights[p] ?? 0;
      const rimmed = i < 1 || j < 1 || i > wide - 2 || j > rows - 2;
      const near = rimmed ? h : ((heights[p - 1] ?? h) + (heights[p + 1] ?? h) + (heights[p - wide] ?? h) + (heights[p + wide] ?? h)) / 4;
      const t = rimmed ? 0.94 : Math.max(0.68, Math.min(1.14, 1 + 7 * (h - near)));
      b.point(spots[3 * p] ?? 0, spots[3 * p + 1] ?? 0, spots[3 * p + 2] ?? 0, sums[3 * p] ?? 0, sums[3 * p + 1] ?? 0, sums[3 * p + 2] ?? 0, red * t, green * t, blue * t, kind, marked(grain, edges[p] ?? 0));
    }
  }

  // The four sides and the back, flat: each side a fan from its two corners behind.
  const corner = (a: number, y: number, k: 0 | 1): Spot => plane.place(a + (lean?.(y)[k] ?? 0), y, depth);
  const [y0, y1, y2, y3] = [feet[0] ?? 0, feet[wide - 1] ?? 0, heads[wide - 1] ?? 0, heads[0] ?? 0];
  const back = [corner(from, y0, 0), corner(to, y1, 1), corner(to, y2, 1), corner(from, y3, 0)] as const;
  const [front, behind] = [plane.place(from, y0, 0), plane.place(from, y0, 1)];
  /** A flat piece of its sides: x, y, z of each point, and three points for each triangle, counter-clockwise from outside in a plane that is not mirrored. */
  const flat = (points: readonly number[], triangles: readonly number[], joint: boolean): void => {
    const start = b.count;
    let x = 0, y = 0, z = 0;
    for (let t = 0; t < triangles.length; t += 3) {
      const p = triangles[t] ?? 0, q = triangles[t + (plane.mirror === true ? 2 : 1)] ?? 0, r = triangles[t + (plane.mirror === true ? 1 : 2)] ?? 0;
      const px = points[3 * p] ?? 0, py = points[3 * p + 1] ?? 0, pz = points[3 * p + 2] ?? 0;
      const ax = (points[3 * q] ?? 0) - px, ay = (points[3 * q + 1] ?? 0) - py, az = (points[3 * q + 2] ?? 0) - pz;
      const bx = (points[3 * r] ?? 0) - px, by = (points[3 * r + 1] ?? 0) - py, bz = (points[3 * r + 2] ?? 0) - pz;
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (nx * nx + ny * ny + nz * nz < 1e-20) continue;
      b.triangle(start + p, start + q, start + r);
      x += nx;
      y += ny;
      z += nz;
    }
    const sawn = joint ? undefined : look.sawn;
    const tone = sawn ? 1 : 0.86 * (look.sides ?? 1);
    const [r, g, u] = sawn?.tint ?? look.tint;
    // A side in a joint leans its normals the way the face looks and says that it lies in the joint (Stones.close).
    const out = joint ? 1.3 * Math.sqrt(x * x + y * y + z * z) : 0;
    const mark = marked(grain, joint ? -0.012 : EDGE.most);
    for (let p = 0; p < points.length; p += 3) {
      b.point(points[p] ?? 0, points[p + 1] ?? 0, points[p + 2] ?? 0, x + out * (front[0] - behind[0]), y + out * (front[1] - behind[1]), z + out * (front[2] - behind[2]), r * tone, g * tone, u * tone, (sawn?.face ?? kind) + (joint ? 0.9 : 0), mark);
    }
  };
  /** The side behind the `n` points of the grid from `first` on, which run counter-clockwise round its face, to the corners behind the two ends. */
  const side = (first: number, step: number, n: number, one: Spot, other: Spot, joint: boolean): void => {
    const points: number[] = [];
    for (let k = 0; k < n; k++) {
      const p = 3 * (first + k * step);
      points.push(spots[p] ?? 0, spots[p + 1] ?? 0, spots[p + 2] ?? 0);
    }
    points.push(one[0], one[1], one[2], other[0], other[1], other[2]);
    const half = n >> 1;
    const triangles = [n, n + 1, half];
    for (let i = 0; i < n - 1; i++) triangles.push(i < half ? n : n + 1, i + 1, i);
    flat(points, triangles, joint);
  };
  side(0, 1, wide, back[0], back[1], below);
  side(wide - 1, wide, rows, back[1], back[2], right);
  side(count - 1, -1, wide, back[2], back[3], over);
  side(count - wide, -wide, rows, back[3], back[0], left);
  flat(back.flatMap((spot) => [spot[0], spot[1], spot[2]]), [0, 2, 1, 0, 3, 2], false);
}

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * The face of a stone left undressed (P4, the south wall's rear): a nearly flat boss that stands out of the wall by `boss`, sloped back to the joint along its head and cut
 * under along its foot, with bites out of the foot and a hollow broken out of the face of one in three.
 */
export function undressed(from: number, to: number, y0: number, y1: number, boss: number, seed: number): (a: number, y: number) => number {
  const [broad, small] = [lumps(seed), lumps(seed + 77)];
  const [place, size] = [from + (to - from) * (0.5 + 0.32 * broad(0.5, 9.1)), 0.24 + 0.12 * broad(3.3, 1.7)];
  const hollowed = seed % 3 === 0;
  return (a, y) => {
    const up = Math.max(0, y1 - y), down = Math.max(0, y - y0);
    const shoulder = 0.07 + 0.045 * broad(a * 2.9, 2.2);
    const bite = 0.025 + 0.17 * Math.max(0, broad(a * 1.9, 7.7) - 0.1);
    const ends = smooth(0, 0.05, Math.min(a - from, to - a));
    const flat = Math.min(1, up / shoulder) * Math.min(1, down / bite) ** 0.6;
    // Its broken hollow is steep above and runs out below.
    const hollow = hollowed ? Math.max(0, 1 - ((a - place - 0.5 * (down - 0.16)) / size) ** 2 - ((down - 0.17) / 0.15) ** 2) ** 0.5 : 0;
    return boss * ends * flat * (0.97 + 0.1 * broad(a * 1.1, y * 0.9) - 0.75 * hollow) + 0.06 * boss * small(a * 8, y * 13) - 0.012;
  };
}

/** The rows of such a stone: close together at its foot and along its head, where its face breaks, and wide apart between. */
export const UNDRESSED_ROWS: readonly number[] = [0.012, 0.05, 0.16, -0.15, -0.075, -0.03];

/** The face of a torn place, `out` metres from the wall's plane, going in and out by `rough`. */
export function torn(out: number, rough: number, seed: number): (a: number, y: number) => number {
  const [broad, small] = [lumps(seed), lumps(seed + 31)];
  return (a, y) => out + rough * (0.7 * broad(a * 4.3, y * 5.2) + 0.45 * small(a * 11, y * 13));
}

/** A line across the wall from point to point, and between them straight: the head of a broken stone. */
export function profile(points: readonly (readonly [number, number])[]): (a: number) => number {
  return (a) => {
    for (const [k, [x1, y1]] of points.entries()) {
      if (a > x1 && k < points.length - 1) continue;
      const [x0, y0] = points[Math.max(0, k - 1)] ?? [x1, y1];
      return x1 === x0 ? y1 : y0 + (y1 - y0) * Math.min(1, Math.max(0, (a - x0) / (x1 - x0)));
    }
    return 0;
  };
}
