/**
 * How the two busts of gallery 600 (gallery-busts.ts) are dressed and faced: a skin whose outline at each height is given by hand, open round the face, with
 * folds laid on its front as lines; and a head whose fine lines survive a coarse grid. All in the carving kit's millimetres, the front toward +Z, and without
 * three.js, since the page's worker builds with it too.
 */
import { bell, curve, TAU } from '../collection/sculpture/carve.js';
import type { Out } from '../collection/sculpture/out.js';
import { clamp, hash, mix, smooth } from '../collection/sculpture/vec.js';

/** A place on the front as the photograph shows it: millimetres to its right of the axis, and up. */
export type Spot = readonly [x: number, y: number];

// --- Folds -----------------------------------------------------------------------------------------------------------------------------------------------

/** A fold of cloth: the line it follows, half its width, and how far its ridge stands out. */
export type Fold = readonly [wide: number, high: number, ...line: Spot[]];
/** A fold ready to be asked: its line in short straight pieces, and the box it reaches. */
export interface Laid {
  readonly wide: number;
  readonly high: number;
  readonly line: readonly Spot[];
  readonly box: readonly [x0: number, y0: number, x1: number, y1: number];
}
export const laid = (folds: readonly Fold[]): readonly Laid[] =>
  folds.map(([wide, high, ...path]) => {
    const n = (path.length - 1) * 5;
    const line = Array.from({ length: n + 1 }, (_, k): Spot => [curve(path, k / 5, 0), curve(path, k / 5, 1)]);
    const [xs, ys] = [line.map((p) => p[0]), line.map((p) => p[1])];
    return { wide, high, line, box: [Math.min(...xs) - wide, Math.min(...ys) - wide, Math.max(...xs) + wide, Math.max(...ys) + wide] };
  });

/** How softly one fold runs into the next, millimetres. */
const SOFT = 2.6;
/** How far the cloth stands out at a place of the front: the highest fold there, each rounded on its back, with a sharp valley where two meet. */
function cloth(folds: readonly Laid[], x: number, y: number): number {
  let sum = 1;
  for (const { wide, high, line, box } of folds) {
    if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) continue;
    let [best, at] = [wide * wide, -1];
    for (let k = 1; k < line.length; k += 1) {
      const [a, b] = [line[k - 1] ?? [0, 0], line[k] ?? [0, 0]];
      const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
      const t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy), 0, 1);
      const d = (x - a[0] - t * ux) ** 2 + (y - a[1] - t * uy) ** 2;
      if (d < best) [best, at] = [d, (k - 1 + t) / (line.length - 1)];
    }
    // A fold rises from the cloth and sinks back into it.
    if (at >= 0) sum += Math.exp((high * (1 - best / (wide * wide)) * Math.min(1, 0.25 + 5 * Math.min(at, 1 - at))) / SOFT) - 1;
  }
  return SOFT * Math.log(sum);
}
/** The same on the coarse grid, whose cells are wider than a fold: what is under the whole cell. */
export const clothOf = (o: Out, folds: readonly Laid[]) => (x: number, y: number): number =>
  o.far ? ([[0, 0], [-9, 0], [9, 0], [0, -8], [0, 8]] as const).reduce((sum, [u, v]) => sum + cloth(folds, x + u, y + v) / 5, 0) : cloth(folds, x, y);

/** Upright pleats round the sides and the back, no two as deep: a rounded ridge each turn of `phase`; 0 to 1. */
export const pleat = (phase: number, seed: number): number => Math.abs(Math.sin(phase * Math.PI)) ** 0.7 * (0.55 + 0.45 * hash(Math.floor(phase), seed));

// --- Skins -----------------------------------------------------------------------------------------------------------------------------------------------

/** The outline at a height: how far it reaches to the photograph's left and right, to the front and to the back of the axis. */
export type Level = readonly [y: number, left: number, right: number, front: number, back: number];
/** The opening round a face at a height: from where to where on the front, and how open it is; where it is closed its columns go on as cloth. */
export type Gap = readonly [y: number, from: number, to: number, open: number];

/** A soft curve through values given at rising heights, that never passes them between two. */
function through(rows: readonly (readonly number[])[], y: number, column: number): number {
  let i = 0;
  while (i + 2 < rows.length && (rows[i + 1]?.[0] ?? 0) < y) i += 1;
  const at = (k: number, c: number): number => rows[clamp(k, 0, rows.length - 1)]?.[c] ?? 0;
  const slope = (k: number): number => (at(k + 1, column) - at(k, column)) / Math.max(1e-6, at(k + 1, 0) - at(k, 0));
  const tangent = (k: number): number => {
    if (k <= 0 || k >= rows.length - 1) return slope(clamp(k, 0, rows.length - 2));
    const [p, q] = [slope(k - 1), slope(k)];
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  };
  const long = at(i + 1, 0) - at(i, 0);
  const t = clamp((y - at(i, 0)) / long, 0, 1);
  const [a, b] = [at(i, column), at(i + 1, column)];
  return a + t * t * (3 - 2 * t) * (b - a) + t * (1 - t) * long * ((1 - t) * tangent(i) - t * tangent(i + 1));
}

export interface Skin {
  readonly levels: readonly Level[];
  readonly gap: readonly Gap[];
  /** How far the throat behind the opening reaches from the axis, and how far the cloth's edge round the opening stands up. */
  readonly throat: number;
  readonly rim: number;
  /** What lies on the outline: how far out, at a turn `a` from the front (toward the photograph's right), a height `y`, and its place on the front, `x`. */
  readonly over: (a: number, x: number, y: number) => number;
  /** The heights of the coarse grid's rows and its columns round the back; the fine grid's columns and rows. */
  readonly rows: readonly number[];
  readonly around: number;
  readonly fine: readonly [columns: number, rows: number];
}

/** Takes out of a fine grid's distances the teeth that a narrow valley leaves where it crosses the grid at a slant; a step, as at the opening's edge, stays. */
function settle(radii: Float64Array, count: number): void {
  const before = radii.slice();
  for (let n = count; n < before.length - count; n += 1) {
    const row = n - (n % count);
    const here = before[n] ?? 0;
    let sum = 0;
    for (const k of [row + ((n + 1) % count), row + ((n - row + count - 1) % count), n + count, n - count]) sum += clamp((before[k] ?? 0) - here, -4, 4);
    radii[n] = here + sum / 6;
  }
}

/** Columns of a skin in its opening, coarse and fine. */
const INSIDE = [7, 26] as const;
/** The steps a skin's way round the back is measured in, to lay its columns even along the cloth: at the back they are 2.4 times as wide as elsewhere. */
const WAY = 72;
const BACK = 2.4;

/** A skin at one height: where its columns stand, how far its outline is at a turn, and the place on the front a turn stands for. */
interface Line {
  readonly y: number;
  readonly middle: number;
  readonly open: number;
  readonly turnOf: (column: number) => number;
  readonly out: (a: number) => number;
  readonly flat: (a: number) => number;
}
function lineAt({ levels, gap }: Skin, y: number, inside: number, outside: number): Line {
  const [left, right, front, back] = [1, 2, 3, 4].map((c) => through(levels, y, c)) as [number, number, number, number];
  const [middle, half] = [(left + right) / 2, (right - left) / 2];
  const out = (a: number): number => {
    const [s, c] = [Math.abs(Math.sin(a)) / half, Math.cos(a) / (Math.cos(a) > 0 ? front : -back)];
    return (s ** 2.3 + Math.abs(c) ** 2.3) ** (-1 / 2.3);
  };
  const turnAt = (x: number): number => {
    let a = 0;
    for (let k = 0; k < 6; k += 1) a = Math.asin(clamp((x - middle) / out(a), -0.995, 0.995));
    return a;
  };
  const [from, to] = [turnAt(through(gap, y, 1)), turnAt(through(gap, y, 2))];
  const long = TAU - to + from;
  const way = [0];
  for (let k = 1; k <= WAY; k += 1) {
    const [p, q] = [to + (long * (k - 1)) / WAY, to + (long * k) / WAY];
    const step = Math.hypot(out(q) * Math.sin(q) - out(p) * Math.sin(p), out(q) * Math.cos(q) - out(p) * Math.cos(p));
    way.push((way[k - 1] ?? 0) + step / mix(BACK, 1, smooth(-0.35, 0, Math.cos(q))));
  }
  const turnOf = (column: number): number => {
    if (column < inside) return from + ((to - from) * column) / (inside - 1);
    const at = ((column - inside + 1) / (outside + 1)) * (way[WAY] ?? 1);
    let k = 1;
    while (k < WAY && (way[k] ?? 0) < at) k += 1;
    const [p, q] = [way[k - 1] ?? 0, way[k] ?? 1];
    return to + (long * (k - 1 + (at - p) / (q - p))) / WAY;
  };
  // Where the skin runs off into the depth the front goes on past the outline, so that a fold there is not drawn out.
  const flat = (a: number): number => {
    const [x, z] = [out(a) * Math.sin(a), out(a) * Math.cos(a)];
    return middle + x + Math.sign(x) * 0.5 * Math.max(0, 0.6 * front - z);
  };
  return { y, middle, open: through(gap, y, 3), turnOf, out, flat };
}

/** Heights of a fine grid's rows, from `low` to `high`: closer together at the crown, which closes there like a dome, and under the arch the opening ends in. */
function heights(count: number, low: number, high: number, arch: number): readonly number[] {
  const steps = 1200;
  const sum = [0];
  for (let k = 1; k <= steps; k += 1) {
    const t = (k - 0.5) / steps;
    const y = mix(low, high, t);
    sum.push((sum[k - 1] ?? 0) + 1 + 4 * smooth(0.9, 1, t) ** 2 + (arch < high ? 2.4 * bell((y - arch + 5) / 8) : 0));
  }
  let k = 1;
  return Array.from({ length: count }, (_, j) => {
    const at = (j / (count - 1)) * (sum[steps] ?? 1);
    while (k < steps && (sum[k] ?? 0) < at) k += 1;
    const [p, q] = [sum[k - 1] ?? 0, sum[k] ?? 1];
    return mix(low, high, (k - 1 + (at - p) / (q - p)) / steps);
  });
}

/** A closed skin with an opening for a face. */
export function skin(o: Out, form: Skin): void {
  const { levels, gap, throat, rim, over, rows, around, fine } = form;
  const inside = o.far ? INSIDE[0] : INSIDE[1];
  const outside = o.far ? around : fine[0];
  const [low, high] = [levels[0]?.[0] ?? 0, levels[levels.length - 1]?.[0] ?? 1];
  const up = o.far ? rows : heights(fine[1], low, high, gap.filter((row) => row[3] > 0).at(-1)?.[0] ?? high);
  const lines = up.map((y) => lineAt(form, y, inside, outside));
  const count = inside + outside;
  const [turns, radii, lights] = [new Float64Array(count * up.length), new Float64Array(count * up.length), new Float32Array(count * up.length)];
  for (const [j, { y, open, turnOf, out, flat }] of lines.entries()) {
    for (let i = 0; i < count; i += 1) {
      const a = turnOf(i);
      const front = Math.atan2(Math.sin(a), Math.cos(a));
      const lift = over(front, flat(front), y);
      // The cloth's edge stands up along both sides of the opening, over the hollow with the throat in it.
      const edge = i < inside ? 0 : Math.min(i - inside + 1, count - i) * (o.far ? 3 : 1);
      const [cover, hollow] = [out(a) + lift + open * rim * bell((edge - 2.5) / 2.2), -5 * Math.log(Math.exp(-throat / 5) + Math.exp(-0.14 * out(a)))];
      const sunk = i < inside ? open * (o.far ? 1 : smooth(-1.5, 4, Math.min(i, inside - 1 - i))) : 0;
      turns[j * count + i] = a;
      radii[j * count + i] = Math.max(1, mix(cover, hollow, sunk));
      lights[j * count + i] = mix(1 - 0.3 * smooth(3, -2, lift), 0.55, sunk);
    }
  }
  if (!o.far) for (let pass = 0; pass < 2; pass += 1) settle(radii, count);
  const first = o.grid(count, up.length, (i, j) => {
    const [a, r] = [turns[j * count + i] ?? 0, radii[j * count + i] ?? 1];
    return [(lines[j]?.middle ?? 0) + r * Math.sin(a), up[j] ?? 0, r * Math.cos(a)];
  }, { wrap: true, shade: (i, j) => lights[j * count + i] ?? 1 });
  for (const end of [false, true]) {
    const from = first + (end ? up.length - 1 : 0) * count;
    const at = (i: number, c: number): number => o.pos[(from + i) * 3 + c] ?? 0;
    const line = lines[end ? up.length - 1 : 0];
    const middle = o.vertex(line?.middle ?? 0, line?.y ?? 0, 0, 0, end ? 1 : -1, 0, 0.8);
    const edge = Array.from({ length: count }, (_, i) => o.vertex(at(i, 0), at(i, 1), at(i, 2), 0, end ? 1 : -1, 0, 0.8));
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length] ?? p;
      if (end) o.tri(middle, p, q);
      else o.tri(middle, q, p);
    });
  }
}

/**
 * Builds a head's face about its own middle. The kit marks lids, nostrils and lips in lines a millimetre wide, which on the coarse grid spread over whole
 * cells and look like holes from across the room: there they are drawn lighter, and the slopes beside them gentler.
 */
export function facing(o: Out, build: () => void): void {
  const from = o.vertexCount;
  o.part('face', build);
  if (!o.far) return;
  for (let v = from; v < o.vertexCount; v += 1) {
    o.shade[v] = mix(1, o.shade[v] ?? 1, 0.2);
    const out = [o.pos[3 * v] ?? 0, 0.35 * (o.pos[3 * v + 1] ?? 0), (o.pos[3 * v + 2] ?? 0) + 12];
    const far = Math.hypot(...out) || 1;
    const n = out.map((c, k) => mix(o.nor[3 * v + k] ?? 0, c / far, 0.62));
    const long = Math.hypot(...n) || 1;
    n.forEach((c, k) => { o.nor[3 * v + k] = Math.fround(c / long); });
  }
}
