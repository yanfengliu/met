/**
 * The leaf atlas: one texture holding a small spray of each plant's leaves, drawn here from outlines (./leaf-shapes.ts), so the page loads no picture.
 * Each cell is a square seen square on, its twig entering at the middle of the bottom edge. Channels, for ./leaf-material.ts:
 *   red, green: the blade's tilt across and up the cell, 0.5 for flat; blue: under 0.12 wood, above it how light the leaf is; alpha: distance to the
 *   outline, 0.5 on it, so that an edge stays sharp however near the eye comes.
 */
import { seeded } from '../model/site/random.js';
import { BOX_LEAF, LINDEN_LEAF, PARK_LEAF, PETAL, PLANE_LEAF, ribLeaf } from './leaf-shapes.js';
import type { LeafPoint, LeafShape } from './leaf-shapes.js';

const CELL = 512;
const COLUMNS = 4;
const ROWS = 5;
/** The texture's two sides, texels, and its size for shaders. */
export const ATLAS_ACROSS = CELL * COLUMNS;
export const ATLAS_UP = CELL * ROWS;
export const ATLAS_SIZE = `vec2(${(CELL * COLUMNS).toFixed(1)}, ${(CELL * ROWS).toFixed(1)})`;
/** Texels over which alpha runs from 0 to 1 across an outline. */
const SOFT = 8;

/** The cells, left to right and bottom to top. The first six are near sprays, whose clumps stand in the row `CLUMPS`; in the top row each clump stands beside its spray (`FAR_CELL`). */
const CELL_NAMES = [
  'planeA', 'planeB', 'lindenA', 'lindenB', 'parkA', 'parkB', 'magnoliaFan', 'magnoliaTop', 'box', 'flowers', 'grass', 'leaves', 'planeFar', 'lindenFar', 'parkFarA', 'parkFarB',
  'pine', 'pineFar', 'sprig', 'sprigFar',
] as const;
const CLUMPS = 3;
export type CellName = (typeof CELL_NAMES)[number];

/** Where a cell lies in the texture: its corner and its size, in texture coordinates. */
export interface CellUv {
  readonly u: number;
  readonly v: number;
  readonly w: number;
  readonly h: number;
}

/** A cell's place, two texels in from its edge. */
export function cellUv(name: CellName): CellUv {
  const at = CELL_NAMES.indexOf(name);
  const pad = 2 / CELL;
  return { u: ((at % COLUMNS) + pad) / COLUMNS, v: (Math.floor(at / COLUMNS) + pad) / ROWS, w: (1 - 2 * pad) / COLUMNS, h: (1 - 2 * pad) / ROWS };
}

/** GLSL: takes a point of a near spray's cell to the same point of its kind's clump, whose leaves are drawn at two fifths the size, for cards that have grown. */
export const FAR_CELL = /* glsl */ `
vec2 farCell(vec2 at) {
  const vec2 cells = vec2(${COLUMNS.toFixed(1)}, ${ROWS.toFixed(1)});
  vec2 cell = floor(at * cells);
  float k = cell.y * cells.x + cell.x;
  if (k > ${(COLUMNS * (ROWS - 1) - 0.5).toFixed(1)}) return at + vec2(mod(cell.x, 2.) < .5 ? 1. / cells.x : 0., 0.);
  if (k > 5.5) return at;
  return at + (vec2(k < 3.5 ? floor(k * .5) : k - 2., ${CLUMPS.toFixed(1)}) - cell) / cells;
}
`;

/** A point of the texture that is all wood: twigs drawn as geometry read it. */
export const WOOD_UV: readonly [number, number] = [(2 + 0.03) / COLUMNS, (2 + 0.97) / ROWS];

/** A magnolia's leaf: a stiff plain oval on a strong midrib. */
const MAGNOLIA_LEAF = ribLeaf([0, 0.075, 0.125, 0.155, 0.17, 0.17, 0.155, 0.12, 0.065, 0], 0, 0, 11, 0.34);
/** A pine's needle, drawn four times as thick as it is, so that a shoot's brush stays whole where a texel holds many. */
const NEEDLE = ribLeaf([0, 0.03, 0.036, 0.037, 0.036, 0.034, 0.03, 0.024, 0.014, 0], 0, 0, 0.1, 0.2);
const BLADE = ribLeaf([0.03, 0.03, 0.029, 0.027, 0.025, 0.022, 0.018, 0.013, 0.007, 0], 0, 0, 0.1, 0.3);

/** A shape worked out once, on a grid over its own box a little wider than its outline, and read many times: distance, vein and tilt at each point. */
interface Stamp {
  readonly left: number;
  readonly bottom: number;
  /** Grid steps to a leaf's length, each way. */
  readonly across: number;
  readonly up: number;
  readonly values: Float32Array;
}
const STAMP = 144;
const STAMP_TOP = 1.08;
const stamps = new Map<LeafShape, Stamp>();

function stampOf(shape: LeafShape): Stamp {
  const known = stamps.get(shape);
  if (known !== undefined) return known;
  const left = -(shape.half + 0.1);
  const bottom = -(shape.back + 0.1);
  const [across, up] = [(STAMP - 1) / (-2 * left), (STAMP - 1) / (STAMP_TOP - bottom)];
  const values = new Float32Array(STAMP * STAMP * 4);
  const point: LeafPoint = { inside: 0, vein: 0, tiltX: 0, tiltY: 0 };
  for (let j = 0; j < STAMP; j += 1) {
    for (let i = 0; i < STAMP; i += 1) {
      shape.at(left + i / across, bottom + j / up, point);
      values.set([point.inside, point.vein, point.tiltX, point.tiltY], 4 * (j * STAMP + i));
    }
  }
  const stamp = { left, bottom, across, up, values };
  stamps.set(shape, stamp);
  return stamp;
}

class Painter {
  private readonly data: Uint8Array;
  private readonly x0: number;
  private readonly y0: number;
  /** Where in the cell the next strokes go: a corner, a turn, a scale, how much lighter they are, and which way the whole of them tilts. */
  private frame = { x: 0, y: 0, turn: 0, c: 1, s: 0, k: 1, light: 0, leanX: 0, leanY: 0 };

  constructor(data: Uint8Array, cell: CellName) {
    const at = CELL_NAMES.indexOf(cell);
    this.data = data;
    this.x0 = (at % COLUMNS) * CELL;
    this.y0 = Math.floor(at / COLUMNS) * CELL;
  }

  /**
   * Draws what `picture` draws, as a whole cell `k` of this one across whose foot's middle stands at (x, y), turned `turn` radians clockwise, lighter by
   * `light` and tilted by `lean`.
   */
  inset(x: number, y: number, turn: number, k: number, light: number, lean: readonly [number, number], picture: (p: Painter) => void): void {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const before = this.frame;
    this.frame = { x: x - 0.5 * k * c, y: y + 0.5 * k * s, turn, c, s, k, light, leanX: lean[0], leanY: lean[1] };
    picture(this);
    this.frame = before;
  }

  private placed(x: number, y: number): readonly [number, number] {
    const f = this.frame;
    return [f.x + f.k * (x * f.c + y * f.s), f.y + f.k * (y * f.c - x * f.s)];
  }

  /** A leaf `length` cells long whose stalk joins at (x, y), its tip `angle` radians clockwise from up; it darkens what lies behind its edge. */
  leaf(shape: LeafShape, atX: number, atY: number, way: number, long: number, lightness: number, leanX = 0, leanY = 0): void {
    const { data } = this;
    const [x, y] = this.placed(atX, atY);
    const [angle, length, shade] = [way + this.frame.turn, long * this.frame.k, lightness + this.frame.light];
    const stamp = stampOf(shape);
    const { values } = stamp;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    // The leaf's own box, a little wider for its soft edge and the shade it throws, turned into the cell.
    const wide = (shape.half + 0.1) * length;
    const low = -(shape.back + 0.1) * length;
    const high = 1.08 * length;
    const xs = [low * s, high * s];
    const ys = [low * c, high * c];
    const across = Math.abs(wide * c);
    const up = Math.abs(wide * s);
    const i0 = Math.max(1, Math.floor((x + Math.min(...xs) - across) * CELL));
    const i1 = Math.min(CELL - 2, Math.ceil((x + Math.max(...xs) + across) * CELL));
    const j0 = Math.max(1, Math.floor((y + Math.min(...ys) - up) * CELL));
    const j1 = Math.min(CELL - 2, Math.ceil((y + Math.max(...ys) + up) * CELL));
    const scale = 1 / length;
    const texels = length * CELL;
    // On each row only the texels where the leaf's own box lies: between `from` and `to` along it, `wide` to either side; a texel to spare at both ends.
    const cut = (rise: number, at: number, from: number, to: number): readonly [number, number] => {
      if (Math.abs(rise) < 1e-9) return at < from || at > to ? [1, 0] : [i0, i1];
      const [a, b] = [(from - at) / rise, (to - at) / rise];
      return [(x + Math.min(a, b)) * CELL - 1.5, (x + Math.max(a, b)) * CELL + 0.5];
    };
    for (let j = j0; j <= j1; j += 1) {
      const dy = (j + 0.5) / CELL - y;
      const [a0, a1] = cut(c, -dy * s, -wide, wide);
      const [b0, b1] = cut(s, dy * c, low, high);
      const end = Math.min(i1, Math.ceil(Math.min(a1, b1)));
      for (let i = Math.max(i0, Math.floor(Math.max(a0, b0))); i <= end; i += 1) {
        const dx = (i + 0.5) / CELL - x;
        const lx = (dx * c - dy * s) * scale;
        const ly = (dx * s + dy * c) * scale;
        const u = (lx - stamp.left) * stamp.across;
        const v = (ly - stamp.bottom) * stamp.up;
        if (u < 0 || v < 0 || u >= STAMP - 1 || v >= STAMP - 1) continue;
        const iu = Math.floor(u);
        const iv = Math.floor(v);
        const fu = u - iu;
        const fv = v - iv;
        const near = 4 * (iv * STAMP + iu);
        const above = near + 4 * STAMP;
        const inside = ((values[near] ?? 0) * (1 - fu) + (values[near + 4] ?? 0) * fu) * (1 - fv) + ((values[above] ?? 0) * (1 - fu) + (values[above + 4] ?? 0) * fu) * fv;
        const alpha = 0.5 + (inside * texels) / SOFT;
        if (alpha <= 0 && inside <= -0.16) continue;
        const at = ((this.y0 + j) * CELL * COLUMNS + this.x0 + i) * 4;
        if (alpha >= 0.5) {
          const mid = 4 * (Math.round(v) * STAMP + Math.round(u));
          const tx = (values[mid + 2] ?? 0) + leanX;
          const ty = (values[mid + 3] ?? 0) + leanY;
          data[at] = 127.5 + 127 * Math.max(-1, Math.min(1, tx * c + ty * s + this.frame.leanX));
          data[at + 1] = 127.5 + 127 * Math.max(-1, Math.min(1, ty * c - tx * s + this.frame.leanY));
          data[at + 2] = 255 * Math.min(1, Math.max(0.2, shade + 0.13 * (values[mid + 1] ?? 0) - 0.1 * Math.max(0, ly - 0.7)));
        } else if (inside > -0.16) {
          const behind = data[at + 2] ?? 0;
          if ((data[at + 3] ?? 0) > 127 && behind > 40) data[at + 2] = Math.max(50, behind * (1 - 0.34 * (1 + inside / 0.16)));
        }
        data[at + 3] = Math.max(data[at + 3] ?? 0, Math.min(255, Math.max(0, alpha * 255)));
      }
    }
  }

  /** A twig from a to b, its radii in cells. */
  twig(fromX: number, fromY: number, toX: number, toY: number, from: number, to: number): void {
    const { data } = this;
    const [[ax, ay], [bx, by]] = [this.placed(fromX, fromY), this.placed(toX, toY)];
    const [ra, rb] = [from * this.frame.k, to * this.frame.k];
    // Half the soft edge lies outside the twig.
    const reach = Math.max(ra, rb) + (0.5 * SOFT) / CELL;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) * CELL));
    const i1 = Math.min(CELL - 1, Math.ceil((Math.max(ax, bx) + reach) * CELL));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach) * CELL));
    const j1 = Math.min(CELL - 1, Math.ceil((Math.max(ay, by) + reach) * CELL));
    const ex = bx - ax;
    const ey = by - ay;
    const over = 1 / Math.max(1e-9, ex * ex + ey * ey);
    const length = Math.sqrt(1 / over);
    // On each row only the texels as near the twig's line as it is thick, and one to spare at both ends.
    const slant = Math.abs(ey) < 1e-9 ? 0 : 1 / ey;
    const spread = reach * length * Math.abs(slant);
    for (let j = j0; j <= j1; j += 1) {
      const py = (j + 0.5) / CELL - ay;
      const middle = ax + py * ex * slant;
      const start = slant === 0 ? i0 : Math.max(i0, Math.floor((middle - spread) * CELL - 1.5));
      const end = slant === 0 ? i1 : Math.min(i1, Math.ceil((middle + spread) * CELL + 0.5));
      for (let i = start; i <= end; i += 1) {
        const px = (i + 0.5) / CELL - ax;
        const t = Math.min(1, Math.max(0, (px * ex + py * ey) * over));
        const off = (px * ey - py * ex) / length;
        const r = ra + (rb - ra) * t;
        const alpha = 0.5 + ((r - Math.hypot(px - ex * t, py - ey * t)) * CELL) / SOFT;
        if (alpha <= 0) continue;
        const at = ((this.y0 + j) * CELL * COLUMNS + this.x0 + i) * 4;
        if (alpha >= 0.5) {
          const across = Math.max(-1, Math.min(1, off / r)) * 0.8;
          data[at] = 127.5 + (127 * across * ey) / length;
          data[at + 1] = 127.5 - (127 * across * ex) / length;
          data[at + 2] = 14;
        }
        data[at + 3] = Math.max(data[at + 3] ?? 0, Math.min(255, alpha * 255));
      }
    }
  }
}

type Random = () => number;
const between = (random: Random, a: number, b: number): number => a + (b - a) * random();

/** A twig that bends a little, with leaves by turns to its left and right and one at its end, all lengths in cells. */
function spray(p: Painter, random: Random, shape: LeafShape, o: {
  readonly x: number; readonly y: number; readonly angle: number; readonly length: number; readonly bend: number; readonly nodes: number;
  readonly leaf: number; readonly stalk: number; readonly spread: number; readonly radius: number; readonly from: number;
}): void {
  const points: [number, number, number][] = [];
  let { x, y } = o;
  const steps = 14;
  for (let k = 0; k <= steps; k += 1) {
    const a = o.angle + o.bend * (k / steps);
    points.push([x, y, a]);
    x += (Math.sin(a) * o.length) / steps;
    y += (Math.cos(a) * o.length) / steps;
  }
  const at = (t: number): [number, number, number] => points[Math.min(steps, Math.max(0, Math.round(t * steps)))] ?? [o.x, o.y, o.angle];
  for (let k = 0; k < steps; k += 1) {
    const [ax, ay] = points[k] ?? [0, 0];
    const [bx, by] = points[k + 1] ?? [0, 0];
    p.twig(ax, ay, bx, by, o.radius * (1 - (0.7 * k) / steps), o.radius * (1 - (0.7 * (k + 1)) / steps));
  }
  const placed: { x: number; y: number; a: number; length: number }[] = [];
  for (let k = 0; k < o.nodes; k += 1) {
    const t = o.from + ((1 - o.from) * k) / o.nodes;
    const [nx, ny, na] = at(t);
    const side = k % 2 === 0 ? 1 : -1;
    const a = na + side * o.spread * between(random, 0.75, 1.2);
    const stalk = o.stalk * between(random, 0.7, 1.2);
    const lx = nx + Math.sin(a) * stalk;
    const ly = ny + Math.cos(a) * stalk;
    p.twig(nx, ny, lx, ly, o.radius * 0.35, o.radius * 0.3);
    placed.push({ x: lx, y: ly, a: a + between(random, -0.3, 0.3), length: o.leaf * between(random, 0.72, 1.12) });
  }
  const [ex, ey, ea] = at(1);
  placed.push({ x: ex, y: ey, a: ea + between(random, -0.2, 0.2), length: o.leaf * between(random, 0.85, 1.05) });
  // Painted in a shuffled order, so no side always lies in front.
  const order = placed.map((leaf) => ({ leaf, key: random() })).sort((a, b) => a.key - b.key);
  order.forEach(({ leaf }, k) => {
    const front = k / Math.max(1, order.length - 1);
    p.leaf(shape, leaf.x, leaf.y, leaf.a, leaf.length, 0.5 + 0.18 * front + between(random, -0.09, 0.09), between(random, -0.3, 0.3), between(random, -0.3, 0.3));
  });
}

function planeCell(p: Painter, random: Random): void {
  // Leaves 10 to 13 cm from stalk to tip, half as wide again, on a cell 0.95 m across.
  for (const [t, side] of [[0.16, -1], [0.3, 1], [0.46, -1], [0.6, 1]] as const) {
    spray(p, random, PLANE_LEAF, { x: 0.5, y: t * 0.76, angle: side * between(random, 0.85, 1.15), length: 0.3 - t * 0.14, bend: -side * 0.5, nodes: 3, leaf: 0.122, stalk: 0.06, spread: 1, radius: 0.0055, from: 0.3 });
  }
  spray(p, random, PLANE_LEAF, { x: 0.5, y: 0, angle: between(random, -0.12, 0.12), length: 0.8, bend: between(random, -0.3, 0.3), nodes: 6, leaf: 0.128, stalk: 0.06, spread: 1.05, radius: 0.0085, from: 0.24 });
}

function lindenCell(p: Painter, random: Random): void {
  // Leaves 6 to 7 cm long on a cell 0.62 m across: a flat fan, its side twigs in one plane.
  for (const [t, side] of [[0.12, 1], [0.2, -1], [0.3, 1], [0.4, -1], [0.52, 1], [0.62, -1]] as const) {
    spray(p, random, LINDEN_LEAF, { x: 0.5, y: t * 0.8, angle: side * between(random, 0.8, 1.1), length: 0.42 - t * 0.24, bend: -side * 0.35, nodes: 7, leaf: 0.105, stalk: 0.032, spread: 0.95, radius: 0.004, from: 0.12 });
  }
  spray(p, random, LINDEN_LEAF, { x: 0.5, y: 0, angle: 0, length: 0.86, bend: between(random, -0.2, 0.2), nodes: 9, leaf: 0.108, stalk: 0.034, spread: 1, radius: 0.0065, from: 0.12 });
}

function parkCell(p: Painter, random: Random): void {
  // Leaves 8 to 10 cm long on a cell 1.12 m across, as an elm's.
  for (let k = 0; k < 11; k += 1) {
    const [t, side] = [0.05 + 0.062 * k, k % 2 === 0 ? 1 : -1];
    spray(p, random, PARK_LEAF, { x: 0.5, y: t, angle: side * between(random, 0.75, 1.15), length: 0.46 - 0.4 * Math.abs(t - 0.2), bend: -side * between(random, 0.25, 0.6), nodes: 10, leaf: 0.082, stalk: 0.008, spread: 0.85, radius: 0.0036, from: 0.08 });
  }
  spray(p, random, PARK_LEAF, { x: 0.5, y: 0, angle: 0, length: 0.9, bend: between(random, -0.2, 0.2), nodes: 16, leaf: 0.082, stalk: 0.008, spread: 0.9, radius: 0.006, from: 0.14 });
}

/** Young leaves on a spray of last year's twigs, half grown, with the sky between them: a tree in late April. */
function sprigCell(p: Painter, random: Random): void {
  for (let k = 0; k < 9; k += 1) {
    const [t, side] = [0.08 + 0.074 * k, k % 2 === 0 ? 1 : -1];
    spray(p, random, PARK_LEAF, { x: 0.5, y: t, angle: side * between(random, 0.6, 1.05), length: 0.44 - 0.42 * Math.abs(t - 0.24), bend: -side * between(random, 0.2, 0.5), nodes: 6, leaf: 0.06, stalk: 0.006, spread: 0.8, radius: 0.0042, from: 0.16 });
  }
  spray(p, random, PARK_LEAF, { x: 0.5, y: 0, angle: 0, length: 0.9, bend: between(random, -0.2, 0.2), nodes: 9, leaf: 0.06, stalk: 0.006, spread: 0.85, radius: 0.007, from: 0.2 });
}

/** A white pine's bough end: a dozen shoots, each a soft brush of needles 11 cm long that point up along it, on a cell 0.94 m across. */
function pineCell(p: Painter, random: Random): void {
  const shoot = (x: number, y: number, angle: number, length: number, own: number): void => {
    const [ex, ey] = [x + length * Math.sin(angle), y + length * Math.cos(angle)];
    p.twig(x, y, ex, ey, 0.0055, 0.003);
    const needles = 30;
    for (let k = 0; k < needles; k += 1) {
      // From the foot of this year's growth to its tip, the last ones along it.
      const t = 0.34 + (0.66 * k) / (needles - 1);
      const side = k % 2 === 0 ? 1 : -1;
      const a = angle + side * (0.95 - 0.78 * t) * between(random, 0.55, 1.15);
      p.leaf(NEEDLE, x + (ex - x) * t, y + (ey - y) * t, a, between(random, 0.1, 0.135), own + 0.2 * t + between(random, -0.12, 0.12), side * 0.35 + between(random, -0.35, 0.35), between(random, -0.3, 0.3));
    }
  };
  p.twig(0.5, 0, 0.5, 0.74, 0.011, 0.005);
  for (let k = 0; k < 12; k += 1) {
    const [t, side] = [0.1 + 0.056 * k, k % 2 === 0 ? 1 : -1];
    const [x, y] = [0.5, t];
    shoot(x, y, side * between(random, 0.75, 1.2), between(random, 0.24, 0.36) * (1 - 0.4 * t), 0.36 + 0.02 * k);
  }
  shoot(0.5, 0.66, between(random, -0.1, 0.1), 0.2, 0.56);
}

/** A clump of a kind's sprays on one bough, with sky between them, each facing its own way: a small copy of the near cell, turned up and out. */
const clump = (cell: (p: Painter, random: Random) => void) => (p: Painter, random: Random): void => {
  const count = 13;
  const sprays = Array.from({ length: count }, (_, k) => {
    const a = k * 2.39996 + between(random, -0.35, 0.35);
    const r = 0.37 * Math.sqrt((k + 0.3) / count);
    const [x, y] = [0.5 + r * Math.cos(a), 0.51 + r * Math.sin(a)];
    const size = between(random, 0.25, 0.34);
    const turn = Math.atan2(x - 0.5, y + 0.05) * 1.3 + between(random, -0.6, 0.6);
    const lean = [between(random, -0.85, 0.85), between(random, -0.85, 0.85)] as const;
    return { x: x - 0.45 * size * Math.sin(turn), y: Math.max(0.01, y - 0.45 * size * Math.cos(turn)), size, turn, lean, key: random() };
  }).sort((s, t) => s.key - t.key);
  p.twig(0.5, 0, 0.5, 0.6, 0.007, 0.002);
  // Each spray's twig leaves the bough well below it.
  for (const { x, y } of sprays) p.twig(0.5, Math.max(0.05, y - 0.16 - 0.5 * Math.abs(x - 0.5)), x, y, 0.0034, 0.0022);
  sprays.forEach(({ x, y, size, turn, lean }, k) => {
    p.inset(x, y, turn, size, (0.44 * k) / count - 0.29 + between(random, -0.07, 0.07), lean, (own) => {
      cell(own, random);
    });
  });
};

/** Seven stiff leaves fanned out from a shoot's end, seen from the side: a cell 0.36 m across, each leaf about 16 cm long, each tilted and lit its own way. */
function magnoliaFan(p: Painter, random: Random): void {
  p.twig(0.5, 0, 0.5, 0.24, 0.013, 0.011);
  const angles = [-1.5, 1.35, -0.98, 0.86, -0.52, 0.38, -0.06];
  angles.forEach((a, k) => {
    const x = 0.5 + 0.04 * Math.sin(a);
    p.leaf(MAGNOLIA_LEAF, x, 0.12 + 0.03 * k, a + between(random, -0.16, 0.16), between(random, 0.36, 0.5) * (1 - (0.1 * Math.abs(a)) / 1.4), 0.34 + 0.05 * k + between(random, -0.16, 0.16), Math.sin(a) * 0.4 + between(random, -0.5, 0.5), 0.15 + between(random, -0.5, 0.5));
  });
}

/** The same shoot from above: leaves of unequal length round a pale bud, dark gaps between them to the middle. */
function magnoliaTop(p: Painter, random: Random): void {
  const count = 10;
  for (let k = 0; k < count; k += 1) {
    const inner = k >= 7;
    const a = (inner ? ((k - 7) * 2 * Math.PI) / 3 + 0.4 : ((k * 3) % 7) * ((2 * Math.PI) / 7)) + between(random, -0.2, 0.2);
    p.leaf(MAGNOLIA_LEAF, 0.5 + 0.03 * Math.sin(a), 0.5 + 0.03 * Math.cos(a), a, inner ? between(random, 0.24, 0.32) : between(random, 0.34, 0.46), (inner ? 0.62 : 0.46) + between(random, -0.17, 0.17), Math.sin(a) * 0.4 + between(random, -0.5, 0.5), Math.cos(a) * 0.4 + between(random, -0.5, 0.5));
  }
  p.leaf(MAGNOLIA_LEAF, 0.5, 0.46, 0.2, 0.09, 0.9);
}

/** A tight clump of small leaves with gaps at its edge: box, the shrubs and hedges; a cell 0.45 m across. */
function boxCell(p: Painter, random: Random): void {
  for (let k = 0; k < 230; k += 1) {
    const a = random() * Math.PI * 2;
    const front = k / 230;
    // The first leaves reach farthest out; the later ones, in front, crowd the middle.
    const r = Math.sqrt(random()) * (0.44 - 0.13 * front);
    p.leaf(BOX_LEAF, 0.5 + r * Math.sin(a) * 1.02, 0.47 + r * Math.cos(a), a + between(random, -0.9, 0.9), between(random, 0.055, 0.075), 0.4 + 0.32 * front + between(random, -0.08, 0.08), between(random, -0.5, 0.5), between(random, -0.5, 0.5));
  }
}

/** Five-petalled flowers crowded together, as an azalea's: a cell 0.4 m across. */
function flowerCell(p: Painter, random: Random): void {
  for (let k = 0; k < 34; k += 1) {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * 0.4;
    const x = 0.5 + r * Math.sin(a);
    const y = 0.5 + r * Math.cos(a);
    const turn = random() * 6.3;
    const size = between(random, 0.075, 0.095);
    const shade = 0.6 + 0.3 * (k / 34) + between(random, -0.06, 0.06);
    for (let petal = 0; petal < 5; petal += 1) {
      const b = turn + (petal * 2 * Math.PI) / 5;
      p.leaf(PETAL, x, y, b, size, shade, Math.sin(b) * 0.35, Math.cos(b) * 0.35);
    }
    p.leaf(PETAL, x, y - size * 0.1, turn, size * 0.24, 0.34);
  }
}

/** Single blades standing out of a mown lawn, leaning every way: a cell about 7 cm across. */
function grassCell(p: Painter, random: Random): void {
  for (let k = 0; k < 17; k += 1) {
    p.leaf(BLADE, (k + 0.2 + 0.6 * random()) / 17, -0.02, between(random, -0.55, 0.55), between(random, 0.4, 0.98), 0.4 + 0.35 * random(), between(random, -0.6, 0.6), 0.2);
  }
}

/** Loose leaves with wide gaps: the frayed edge of a far crown. */
function looseCell(p: Painter, random: Random): void {
  for (let k = 0; k < 64; k += 1) {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * 0.42;
    p.leaf(PARK_LEAF, 0.5 + r * Math.sin(a), 0.5 + r * Math.cos(a), random() * 6.3, between(random, 0.1, 0.14), 0.45 + 0.3 * random(), between(random, -0.5, 0.5), between(random, -0.5, 0.5));
  }
}

/** The atlas's bytes: the same every time. */
export function leafTexels(): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(CELL * COLUMNS * CELL * ROWS * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 127;
    data[i + 1] = 127;
    data[i + 2] = 148;
  }
  const cells: Readonly<Record<CellName, (p: Painter, random: Random) => void>> = {
    planeA: planeCell, planeB: planeCell, lindenA: lindenCell, lindenB: lindenCell, parkA: parkCell, parkB: parkCell,
    magnoliaFan, magnoliaTop, box: boxCell, flowers: flowerCell, grass: grassCell, leaves: looseCell,
    planeFar: clump(planeCell), lindenFar: clump(lindenCell), parkFarA: clump(parkCell), parkFarB: clump(parkCell),
    pine: pineCell, pineFar: clump(pineCell), sprig: sprigCell, sprigFar: clump(sprigCell),
  };
  CELL_NAMES.forEach((name, k) => {
    cells[name](new Painter(data, name), seeded(4100 + 17 * k));
  });
  // The wood patch, in the corner the grass leaves empty.
  const wood = new Painter(data, 'grass');
  wood.twig(0.03, 0.95, 0.03, 0.99, 0.022, 0.022);
  return data;
}
