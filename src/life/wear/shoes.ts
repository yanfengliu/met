/**
 * Shoes: a sole with an edge that shows, an upper drawn over the toes to the opening, laces and seams on the sheet. Lengths are millimetres for a man's shoe 300 mm long, from the ankle joint: +Z to the toe, +X outward, +Y up from the ground.
 */
import { B, RIGHT_LEG } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import type { Hold } from '../rig/weights.js';
import type { Weights } from '../rig/weights.js';
import type { Paint, Rect } from '../draw/atlas.js';
import type { Sheet } from '../draw/atlas.js';
import { SLOT, addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import type { Body } from '../body/form.js';
import { INTO_SHOE, narrower } from '../body/leg.js';
import { curl, spline } from '../body/spline.js';

export interface ShoeCut {
  /** Thickness of the sole under the foot, metres: it lifts the wearer. */
  readonly sole: number;
  /** Heights of the opening over the sole's top at the heel, the side and the tongue. */
  readonly collar: readonly [heel: number, side: number, tongue: number];
  /** How pointed the toe is: 0 a sneaker, 1 a dress shoe. */
  readonly point: number;
  readonly toeHeight: number;
  /** Extra height under the heel. */
  readonly heel: number;
  readonly laces: boolean;
}
export const SNEAKER: ShoeCut = { sole: 0.027, collar: [58, 41, 78], point: 0, toeHeight: 1, heel: 0, laces: true };
export const DERBY: ShoeCut = { sole: 0.024, collar: [52, 36, 66], point: 0.75, toeHeight: 0.86, heel: 0.008, laces: true };
export const LOAFER: ShoeCut = { sole: 0.018, collar: [53, 40, 58], point: 0.35, toeHeight: 0.95, heel: 0.006, laces: false };
export const BOOT: ShoeCut = { sole: 0.028, collar: [100, 90, 90], point: 0.4, toeHeight: 1, heel: 0.01, laces: false };
export const SHOES = { sneaker: SNEAKER, derby: DERBY, loafer: LOAFER, boot: BOOT } as const satisfies Record<string, ShoeCut>;
export type ShoeName = keyof typeof SHOES;

const LENGTH = 300, HEEL = -72;
/** The sole's reach outward and inward by its length from the heel, over that of a circle. */
const U = [0, 0.05, 0.13, 0.3, 0.46, 0.62, 0.74, 0.85, 0.94, 1];
const OUT = curl(U, [55, 55, 50, 38.5, 39, 47.5, 56.5, 60, 57, 53]);
const IN = curl(U, [52, 51, 47, 33.5, 31.5, 42, 53, 57, 54, 50]);
/** Rows: the sole from its middle to its upper edge, the upper, and the lining turned in. */
const SOLE_ROWS = 6, UPPER_ROWS = 9, LINING_ROWS = 2;
const ROWS = SOLE_ROWS + UPPER_ROWS + LINING_ROWS - 1, COLS = 36;

const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bell = (t: number): number => Math.exp(-t * t);

function outline(a: number, inset: number, cut: ShoeCut): readonly [x: number, z: number, u: number] {
  // A toe is blunter than the end of an oval, a sneaker's most of all.
  const blunt = 1 - (0.26 - 0.08 * cut.point) * step(0, 0.5, Math.cos(a)), c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** blunt, s = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** blunt, u = 0.5 + 0.5 * c;
  const width = spline(s >= 0 ? OUT : IN, u) * (1 - 0.2 * cut.point * step(0.72, 1, u));
  const longer = 10 * cut.point * step(0.8, 1, u);
  const k = 1 - inset / 48;
  return [s * width * k, HEEL + LENGTH / 2 + ((LENGTH / 2) * c) * (1 - inset / (LENGTH / 2)) + longer, u];
}

function shoePoint(row: number, col: number, cut: ShoeCut): V3 {
  const a = (col / COLS) * 2 * Math.PI, sole = cut.sole * 1000;
  // Toes lift off the ground, and the heel of a dress shoe stands higher.
  const spring = (u: number): number => 9 * Math.max(0, (u - 0.74) / 0.26) ** 2 + cut.heel * 1000 * step(0.42, 0.2, u);
  if (row < SOLE_ROWS) {
    const rows: readonly (readonly [inset: number, y: number])[] = [[47, 0.5], [5, 0], [1.2, sole * 0.14], [0, sole * 0.55], [1.4, sole * 0.98], [5.5, sole]];
    const i = Math.min(SOLE_ROWS - 2, Math.floor(row)), t = row - i, p = rows[i] ?? [0, 0], q = rows[i + 1] ?? p;
    const [x, z, u] = outline(a, p[0] + (q[0] - p[0]) * t, cut), y = p[1] + (q[1] - p[1]) * t;
    const lifted = y / sole > 0.9 ? 1 : 1;
    return [x, y + spring(u) * lifted - (cut.heel > 0 && y < sole * 0.5 ? cut.heel * 1000 * step(0.42, 0.2, u) : 0), z];
  }
  const [x0, z0, u0] = outline(a, 5.5, cut), y0 = sole + spring(u0);
  const c = Math.cos(a), s = Math.sin(a);
  // The opening round the ankle.
  const [heel, side, tongue] = cut.collar;
  // A boot reaches above both ankle bones. Leave room round them and
  // the tendon before turning the top in for the lining.
  const high = step(60, 100, side), x1 = s * (35.5 + 11.5 * high), z1 = 2 * (1 - high) + c * ((c > 0 ? 47 : 50) + 7 * high);
  const y1 = sole + cut.heel * 1000 * 0.8 + (c > 0 ? side + (tongue - side) * c ** 1.6 : side + (heel - side) * (-c) ** 1.5);
  const t = Math.min(1, (row - SOLE_ROWS + 1) / UPPER_ROWS);
  if (row <= SOLE_ROWS + UPPER_ROWS - 1) {
    const rise = y1 - y0, low = c > 0 ? 0.36 * cut.toeHeight : 0.34;
    const p: readonly V3[] = [[x0, y0, z0], [x0 * 1.03, y0 + rise * low, z0 + 3 * c], [x1 + (x0 - x1) * 0.44 * (1 - high), y1 - rise * (0.46 + 0.06 * Math.max(0, c) + 0.16 * high), z1 + (z0 - z1) * (0.42 - 0.2 * high)], [x1, y1, z1]];
    const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    const at = (k: 0 | 1 | 2): number => p.reduce((sum, q, i) => sum + q[k] * (w[i] ?? 0), 0);
    // Ease the outside of the leather over the ankle, 24 mm below the edge.
    const y = at(1);
    return [at(0) + 3 * high * s * bell((y - y1 + 24) / 18), y, at(2)];
  }
  const inside = row - (SOLE_ROWS + UPPER_ROWS - 1);
  return [x1 * (1 - 0.11 * Math.min(1, inside)), y1 + 1.5 - Math.max(0, inside - 0.5) * 8, z1 * (1 - 0.1 * Math.min(1, inside)) + 0.2];
}

/** Draws seams, laces and the sole's edge on the sheet. Colours: the shoe's first colour is its upper, the second its sole and laces. */
export function bakeShoe(sheet: Sheet, rect: Rect, cut: ShoeCut): void {
  sheet.bake(rect, {
    rows: ROWS, cols: COLS, closed: true, flip: true,
    at: (row, col, into) => {
      const p = shoePoint(row, col, cut);
      into[0] = p[0] / 1000;
      into[1] = p[1] / 1000;
      into[2] = p[2] / 1000;
    },
    paint: (row, col, p, into) => {
      const x = (p[0] ?? 0) * 1000, y = (p[1] ?? 0) * 1000, z = (p[2] ?? 0) * 1000, a = (col / COLS) * 2 * Math.PI;
      into.tint[3] = 0.5;
      if (row < SOLE_ROWS - 0.6) {
        into.tint[0] = 1;
        into.tint[2] = row < 1.2 ? 0.7 : 0.1 * bell((y - 3) / 4);
        // A line moulded round the edge.
        into.raise = -0.0006 * bell((row - 3.2) / 0.12);
        return;
      }
      into.shade = 0.55 + 0.45 * step(SOLE_ROWS - 1, SOLE_ROWS + 0.5, row);
      const t = (row - SOLE_ROWS + 1) / UPPER_ROWS;
      if (t > 1) {
        into.shade = Math.max(0.3, 0.8 - (t - 1) * 4);
        return;
      }
      paintUpper(x, z, t, a, cut, into);
    },
  }, 0.8);
}

function paintUpper(x: number, z: number, t: number, a: number, cut: ShoeCut, into: Paint): void {
  const seam = (d: number, deep = 0.0006): void => {
    into.raise -= deep * bell(d / 1.1);
    into.shade *= 1 - 0.4 * bell(d / 1.1);
  };
  const front = Math.cos(a) > 0;
  if (cut.laces && front && z > 48) {
    // The facing's edge, the tongue between and the laces across it.
    const half = 13 + 0.09 * (z - 50), tongue = Math.abs(x) - half;
    if (z < 142) {
      into.raise += 0.0016 * step(-1, 1, tongue) - 0.0004;
      into.shade *= 1 - 0.35 * bell(tongue / 2);
      const k = (z - 60) / 14, bar = Math.abs(k - Math.round(k)) * 14;
      if (z > 54 && z < 136 && Math.abs(x) < half + 7) {
        const lace = 1 - step(2.6, 3.8, bar + Math.abs(x) * 0.06);
        into.raise += 0.0026 * Math.sqrt(lace);
        into.tint[0] = Math.max(into.tint[0], lace);
        into.shade = into.shade * (1 - 0.3 * bell((bar - 4.6) / 1.3) * step(half + 8, half, Math.abs(x)));
      }
      seam(Math.abs(x) - half - 17, 0.0004);
    }
  }
  // Toe cap and heel counter.
  seam(z - (168 - 0.012 * x * x), 0.0007);
  if (!front) seam(z + 26 + (t - 0.4) * 22, 0.0005);
  if (cut.collar[1] < 90) seam((t - 0.9) * 40, 0.0004);
}

/** The pair on the feet, and socks that reach `sock` metres up the shin: none when it is 0, for those that end inside the shoe. */
export function shoes(out: MeshBuilder, body: Body, weights: Weights, cut: ShoeCut, layer: number, rect: Rect, step2: number, sock: number): void {
  const k = body.figure.name === 'man' ? 0.001 : 0.00088;
  for (const side of [0, 1] as const) {
    const sign = side === 0 ? 1 : -1, o = side * RIGHT_LEG, foot = body.joints.p[B.foot + o] ?? [0, 0, 0];
    const at = (row: number, col: number): V3 => {
      const p = shoePoint(row, col, cut);
      return [foot[0] + sign * p[0] * k, p[1] * k - cut.sole, p[2] * k];
    };
    const normal = (row: number, col: number): V3 => {
      if (row === 0) return [0, -1, 0];
      const a = at(Math.max(0, row - 0.5), col), b = at(Math.min(ROWS, row + 0.5), col), c = at(row, col - 0.5), d = at(row, col + 0.5);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const, l = -sign * Math.hypot(n[0], n[1], n[2]) - sign * 1e-12;
      return [n[0] / l, n[1] / l, n[2] / l];
    };
    const ball = (body.joints.p[B.toe + o] ?? [0, 0, 0.13])[2];
    const hold = (p: V3): Hold => {
      const t = step(ball - 0.022, ball + 0.026, p[2]);
      return { bone: [B.foot + o, B.toe + o, 0, 0], share: [1 - t, t, 0, 0] };
    };
    addGrid(out, {
      rows: ROWS + 1, cols: COLS, closed: true, flip: side === 0, slot: SLOT.shoe, sheet: layer, rect, mirrored: side === 1,
      position: at, normal, hold: (i, j) => hold(at(i, j)), shade: (i) => (i < 2 ? 0.45 : i < SOLE_ROWS ? 0.75 : 1),
    }, step2);
    if (sock === 0) continue;
    // As many sides as a bare leg has, so that neither comes through the other; the topmost row turns in over the edge.
    // Under a trouser leg a sock draws in: the cloth lies on the shin there, and the more so the fewer sides the leg has.
    const shin = body.shin[side], rows = 8;
    const point = (i: number, j: number, grow: number): V3 => {
      const up = (Math.min(i, rows - 1) / (rows - 1)) * (sock + INTO_SHOE) - INTO_SHOE;
      return shin.point(shin.end - up, (j / 20) * 2 * Math.PI, (i === rows ? -0.002 : grow) - narrower(up) - (sock > 0.08 ? 0.009 * step(0.03, 0.06, up) + (step2 > 1 ? 0.004 * (1 + step2 / 2) * step(0.01, 0.035, up) : 0) : 0));
    };
    addGrid(out, {
      rows: rows + 1, cols: 20, closed: true, flip: side === 0, slot: SLOT.sock, sheet: layer, position: (i, j) => point(i, j, 0.003),
      normal: (i, j) => {
        const a = point(Math.min(i, rows - 1), j, 0), b = point(Math.min(i, rows - 1), j, 0.01), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
      },
      hold: (i, j) => weights.leg(point(i, j, 0), true), shade: () => 0.75,
    }, step2 === 4 ? 4 : step2);
  }
}
