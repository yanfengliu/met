/** What is drawn on tops, coats and dresses: hems, ribs, plackets, pockets and prints. Lengths are metres on the garment as cut (./paint.ts has the seams and stitches). */
import type { V3 } from '../rig/skeleton.js';
import type { Paint } from '../draw/atlas.js';
import { hemStitch, ramp, rowStep, seam, stitches } from './paint.js';
import type { Painter } from './paint.js';
import { idAt } from './pattern.js';
import type { Strip } from './pattern.js';
import { RING, TRUNK, YOKE_ROWS } from './top.js';
import type { Hung } from './top.js';

/** Share of the second colour at a place: metres round the garment from the middle of its panel, metres up, and which panel: front, back or sleeve. */
export type Print = (round: number, up: number, panel: 0 | 1 | 2) => number;

export interface TopStyle {
  /** Where the sleeve is sewn on: metres from the middle at the height of the armpit. */
  readonly armhole: number;
  readonly armpit: number;
  /** Turned hem of the body and of the sleeves, or a ribbed band when `rib` says how high it is. */
  readonly hem: number;
  readonly cuff: number;
  readonly rib?: boolean;
  /** Width of the sleeve binding in metres, dyed to match the neckband on plain tees. */
  readonly binding?: number;
  /** Half the width of the strip that buttons sit on, for a front that closes. */
  readonly placket?: number;
  /** Metres from the middle to each edge of an open front at the hem and at the chest. */
  readonly edge?: readonly [hem: number, chest: number, bottom: number];
  /** A coat's flap: how far over the middle its edge lies. */
  readonly flap?: number;
  /** Heights of a chest pocket's top and of a hip pocket's upper end. */
  readonly chestPocket?: number;
  readonly hipPocket?: number;
  /** A seam across the chest and back, as on a denim jacket. */
  readonly yokeSeam?: number;
  /** Width in metres of the narrow piping set into that seam. */
  readonly piping?: number;
  readonly print?: Print;
  /** How much of the second colour the stitches show. */
  readonly thread?: number;
}

const bell = (t: number): number => Math.exp(-t * t);

function ribs(into: Paint, col: number, per: number): void {
  const wave = Math.sin(col * per * 2 * Math.PI);
  into.raise += 0.0007 * wave;
  into.shade *= 0.9 + 0.1 * wave;
}

export function topPaint(hung: Hung, o: TopStyle): { readonly yoke: Painter; readonly trunk: Painter; readonly sleeve: Painter } {
  const { garment, trunk, sleeves } = hung, down = rowStep(garment, trunk), along = rowStep(garment, sleeves[0]), thread = o.thread ?? 0;
  const { onYoke, onTrunk, overArm, sleeveCol } = rulers(hung);
  const front = (cut: V3, into: Paint): void => {
    const [x, y, z] = cut, side = Math.abs(x);
    if (z <= 0) return;
    if (o.placket !== undefined) {
      const d = side - o.placket;
      into.raise += 0.0014 * ramp(0.0015, -0.0015, d);
      into.shade *= 1 - 0.3 * bell((d - 0.001) / 0.0022);
      stitches(into, d + 0.006, thread);
    }
    if (o.edge !== undefined) {
      const [hem, chest, bottom] = o.edge, d = side - (hem + (chest - hem) * ramp(bottom, o.armpit, y));
      if (y < o.armpit + 0.05) {
        into.raise += 0.0012 * ramp(0.032, 0.029, d);
        stitches(into, d - 0.004, thread);
        stitches(into, d - 0.028, thread);
      }
    }
    if (o.flap !== undefined && y < o.armpit + 0.07) {
      // The left side lies over the right one.
      const d = x + o.flap;
      into.raise += 0.0022 * ramp(-0.0015, 0.0015, d);
      into.shade *= 1 - 0.45 * bell((d + 0.002) / 0.003);
      stitches(into, d - 0.008, thread);
    }
    if (o.chestPocket !== undefined) {
      const w = 0.052, u = side - 0.088, below = o.chestPocket - y, edge = Math.min(w - Math.abs(u), below, 0.115 + 0.018 * (1 - Math.abs(u) / w) - below);
      if (edge > -0.006) {
        into.raise += 0.0011 * ramp(-0.0012, 0.0012, edge);
        into.shade *= 1 - 0.3 * bell((edge + 0.001) / 0.002);
        stitches(into, edge - 0.003, thread);
        if (Math.abs(u) < w) seam(into, below - 0.042, 0.7);
      }
    }
    if (o.hipPocket !== undefined) {
      const t = (o.hipPocket - y) / 0.15, line = 0.088 + 0.05 * t;
      if (t > -0.03 && t < 1.03) {
        const d = side - line;
        into.raise += 0.0013 * ramp(-0.001, 0.001, d) * ramp(0.018, 0.016, d);
        into.shade *= 1 - 0.55 * bell(d / 0.0026);
        stitches(into, d - 0.016, thread);
      }
    }
  };
  const both = (cut: V3, into: Paint): void => {
    if (o.yokeSeam !== undefined) {
      const d = cut[1] - o.yokeSeam;
      if (o.piping !== undefined && o.print === undefined) into.tint[0] = 0.32 * ramp(o.piping / 2 + 0.002, o.piping / 2 - 0.002, Math.abs(d));
      seam(into, d, 0.9);
      stitches(into, d + 0.005, thread);
    }
  };
  return {
    yoke: (row, col, cut, into) => {
      const [x, y, z] = cut, side = Math.abs(x);
      // The armhole runs from the armpit up over the end of the shoulder; the shoulder seam comes to it from the neck, a little ahead of the top.
      const out = side - o.armhole - 0.24 * (y - o.armpit);
      if (o.print !== undefined) into.tint[0] = out > 0 ? o.print(overArm(col) * sleeveCol, o.armpit + (YOKE_ROWS - 1 - row) * 0.0115, 2) : o.print(onYoke(x, z), y, z > 0 ? 0 : 1);
      seam(into, out, 0.9);
      if (thread > 0) stitches(into, out + 0.005, thread);
      if (row > 0.3 && out < 0 && side > 0.05) seam(into, z + 0.004, 0.55);
      if (out < 0) {
        front(cut, into);
        both(cut, into);
      }
    },
    trunk: (row, col, cut, into) => {
      const fromEdge = (trunk.rows - 1 - row) * down;
      if (o.print !== undefined) into.tint[0] = o.print(onTrunk(row, col), cut[1], cut[2] > 0 ? 0 : 1);
      if (o.rib === true) {
        if (fromEdge < o.hem) ribs(into, col, 1.5);
        seam(into, fromEdge - o.hem, 1);
      } else if (o.hem > 0) hemStitch(into, fromEdge, o.hem, thread);
      if (o.rib !== true || fromEdge > o.hem) front(cut, into);
      both(cut, into);
      // Side seams.
      if (Math.abs(cut[0]) > 0.1) seam(into, cut[2] + 0.006, 0.45);
    },
    sleeve: (row, col, cut, into) => {
      const fromEdge = (sleeves[0].rows - 1 - row) * along;
      if (o.print !== undefined) into.tint[0] = o.print((col - 10) * sleeveCol, o.armpit - row * along, 2);
      else if (o.binding !== undefined) into.tint[0] = ramp(o.binding + 0.001, o.binding - 0.001, fromEdge);
      if (o.rib === true) {
        if (fromEdge < o.cuff) ribs(into, col, 1.5);
        seam(into, fromEdge - o.cuff, 1);
      } else hemStitch(into, fromEdge, o.cuff, thread);
    },
  };
}

/** Metres round the body from the middle of the front or the back: for a place on the shoulders, for a row and column of the body, and the width of a sleeve's column. */
function rulers(hung: Hung): { readonly onYoke: (x: number, z: number) => number; readonly onTrunk: (row: number, col: number) => number; readonly overArm: (col: number) => number; readonly sleeveCol: number } {
  const { garment, trunk, sleeves, trunkAt } = hung, cut = garment.shape(), half = TRUNK / 2;
  const at = (s: Strip, i: number, j: number): V3 => {
    const id = idAt(s, i, j) * 3;
    return [cut[id] ?? 0, cut[id + 1] ?? 0, cut[id + 2] ?? 0];
  };
  const gap = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // From the middle of the front (0) and of the back (half way) outward to the side, for each row: a print keeps its size where the garment widens, as on a panel cut from flat cloth.
  const rows = Array.from({ length: trunk.rows }, (_, row) => [0, 1].map((k) => {
    const out: { x: number; far: number }[] = [];
    let far = k === 0 ? Math.abs(at(trunk, row, trunkAt(0))[0]) : 0;
    for (let q = 0; q <= half / 2; q++) {
      const here = at(trunk, row, trunkAt(k === 0 ? q : half - q)), next = at(trunk, row, trunkAt(k === 0 ? q + 1 : half - q - 1));
      out.push({ x: Math.abs(here[0]), far });
      far += gap(here, next);
    }
    return out;
  }));
  return {
    onYoke: (x, z) => {
      const list = rows[0]?.[z > 0 ? 0 : 1] ?? [], side = Math.abs(x);
      let i = 0;
      while (i < list.length - 2 && (list[i + 1]?.x ?? 1) < side) i++;
      const a = list[i] ?? { x: 0, far: 0 }, b = list[i + 1] ?? a, t = b.x - a.x < 1e-4 ? 0 : (side - a.x) / (b.x - a.x);
      return Math.sign(x) * (a.far + (b.far - a.far) * Math.min(1.6, t));
    },
    onTrunk: (row, col) => {
      // Which way round, and how far from the middle of the nearer panel.
      const q = trunk.closed ? (col + half) % TRUNK : col, left = q <= half, near = left ? q : TRUNK - q, front = near <= half / 2, t = front ? near : half - near;
      const above = Math.min(trunk.rows - 2, Math.max(0, Math.floor(row)));
      const [up = 0, down = 0] = [above, above + 1].map((k) => {
        const list = rows[k]?.[front ? 0 : 1] ?? [], i = Math.min(list.length - 2, Math.floor(t)), a = list[i]?.far ?? 0, b = list[i + 1]?.far ?? a;
        return a + (b - a) * (t - i);
      });
      return (left ? 1 : -1) * (up + (down - up) * (row - above));
    },
    // Columns from the top of the shoulder, counted like the sleeve's own.
    overArm: (col) => {
      const ring = hung.yoke.closed ? (col + RING / 2) % RING : col;
      return ring < RING / 2 ? ring - 26 : 78 - ring;
    },
    sleeveCol: gap(at(sleeves[0], 4, 8), at(sleeves[0], 4, 9)),
  };
}

/** Even bands, `on` of the second colour in every `every` metres. */
export const bands = (every: number, on: number, from: number, to: number): Print => (_u, y) => {
  const t = y / every - Math.floor(y / every);
  return ramp(0.02, 0.05, t) * ramp(on / every + 0.05, on / every + 0.02, t) * ramp(from - 0.002, from, y) * ramp(to + 0.002, to, y);
};
/** Woven checks: two sets of soft bands that add up where they cross. */
export const checks = (every: number): Print => (u, y) => {
  const wave = (v: number): number => ramp(0.35, 0.65, 0.5 + 0.5 * Math.sin((v / every) * 2 * Math.PI)), thin = (v: number): number => bell((v / every - Math.round(v / every) - 0.12) / 0.05);
  return Math.min(1, 0.42 * wave(u) + 0.42 * wave(y) + 0.3 * thin(u + every * 0.3) + 0.3 * thin(y + every * 0.3));
};
/** Fine upright stripes. */
export const pinstripes = (every: number): Print => (u) => ramp(0.45, 0.75, 0.5 + 0.5 * Math.cos((u / every) * 2 * Math.PI));
/** Small flowers strewn over the cloth. */
export const flowers = (every: number, size: number): Print => (u0, y, panel) => {
  let best = 0;
  const u = u0 / every, v = y / every;
  for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++)
    for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
      const h = Math.sin(i * 127.1 + j * 311.7 + panel * 91) * 43758.5453, r = h - Math.floor(h), q = Math.sin(h) * 0.5 + 0.5;
      const dx = (u - i - 0.2 - 0.6 * r) * every, dy = (v - j - 0.2 - 0.6 * q) * every, d = Math.hypot(dx, dy), petals = 1 + 0.3 * Math.cos(5 * Math.atan2(dy, dx) + r * 6);
      best = Math.max(best, ramp(1.15, 0.8, d / (size * (0.7 + 0.5 * q) * petals)));
    }
  return best;
};
/** A picture on the chest: a disc with bars across its lower half. */
export const badge = (at: number, size: number): Print => (u, y, panel) => {
  if (panel !== 0) return 0;
  const d = Math.hypot(u, y - at), bar = ((y - at) / size) * 3.2, cutOut = ramp(0.35, 0.5, Math.abs(bar - Math.round(bar)));
  return ramp(size + 0.002, size - 0.002, d) * (y < at ? 0.2 + 0.8 * cutOut : 1);
};
