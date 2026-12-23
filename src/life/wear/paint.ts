/** Seams, stitches, pockets and prints, drawn on a garment's sheet by the place on the garment as cut. Lengths are metres. */
import type { V3 } from '../rig/skeleton.js';
import type { Paint } from '../draw/atlas.js';
import type { Garment, Strip } from './pattern.js';
import { idAt } from './pattern.js';

export type Painter = (row: number, col: number, cut: V3, into: Paint) => void;

const bell = (t: number): number => Math.exp(-t * t);
export const ramp = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Metres from one row of a strip to the next, as cut, down its middle column. */
export function rowStep(g: Garment, s: Strip): number {
  const cut = g.shape(), j = Math.floor(s.cols / 4), a = idAt(s, Math.floor(s.rows / 2), j) * 3, b = idAt(s, s.rows - 1, j) * 3;
  return Math.hypot((cut[a] ?? 0) - (cut[b] ?? 0), (cut[a + 1] ?? 0) - (cut[b + 1] ?? 0), (cut[a + 2] ?? 0) - (cut[b + 2] ?? 0)) / Math.max(1, s.rows - 1 - Math.floor(s.rows / 2));
}

/** Where two pieces are sewn together: a narrow valley with the cloth drawn up a little on both sides. */
export function seam(into: Paint, d: number, deep = 1): void {
  into.raise += (0.0005 * bell(d / 0.0055) - 0.0011 * bell(d / 0.0017)) * deep;
  into.shade *= 1 - 0.34 * deep * bell(d / 0.0022);
}

/** A line of stitches pressed into the cloth; `thread` is how much of the second colour shows. */
export function stitches(into: Paint, d: number, thread = 0, wide = 0.0013): void {
  const on = bell(d / wide);
  into.raise -= 0.0005 * on;
  into.shade *= 1 - 0.22 * on * (1 - thread);
  into.tint[0] = Math.max(into.tint[0], thread * on);
}

/** Two rows of stitches over a hem `up` metres from the edge, and the thicker turned cloth below them. */
export function hemStitch(into: Paint, fromEdge: number, up: number, thread = 0): void {
  into.raise += 0.0007 * ramp(up + 0.001, up - 0.002, fromEdge);
  stitches(into, fromEdge - up, thread);
  if (up > 0.014) stitches(into, fromEdge - up + 0.006, thread);
}

export interface TopPainters {
  readonly yoke: Painter;
  readonly trunk: Painter;
  readonly sleeve: Painter;
}

/** A T-shirt: hems, armholes and shoulder seams. `stripes` gives the share of the second colour by height. */
export function teePaint(g: Garment, trunk: Strip, sleeve: Strip, o: { armhole: number; armpit: number }, stripes?: (y: number) => number): TopPainters {
  const down = rowStep(g, trunk), along = rowStep(g, sleeve);
  return {
    yoke: (row, col, cut, into) => {
      if (stripes !== undefined && Math.abs(cut[0]) < 0.15) into.tint[0] = stripes(cut[1]);
      // The armhole runs from the armpit up over the end of the shoulder; the shoulder seam comes to it from the neck, a little ahead of the top.
      const out = Math.abs(cut[0]) - o.armhole - 0.24 * (cut[1] - o.armpit);
      seam(into, out, 0.9);
      if (row > 0.3 && out < 0 && Math.abs(cut[0]) > 0.05) seam(into, cut[2] + 0.004, 0.55);
    },
    trunk: (row, _col, cut, into) => {
      if (stripes !== undefined) into.tint[0] = stripes(cut[1]);
      hemStitch(into, (trunk.rows - 1 - row) * down, 0.022);
    },
    sleeve: (row, _col, cut, into) => {
      if (stripes !== undefined) into.tint[0] = stripes(cut[1]);
      hemStitch(into, (sleeve.rows - 1 - row) * along, 0.02);
    },
  };
}

/** Jeans: waistband, loops, fly, pockets, seams and the wear of thighs, knees and seat. */
export function jeansPaint(g: Garment, seat: Strip, leg: Strip, o: { rise: number; worn: number; thread: number }): { readonly seat: Painter; readonly leg: Painter } {
  const along = rowStep(g, leg), half = seat.cols / 2;
  const t = o.thread;
  /** Dye goes first where the thigh and the knee push the cloth forward. `u` counts columns from the middle of the front over the hip, `down` metres below the fork. */
  const wear = (u: number, down: number): number => {
    const front = Math.max(0, Math.cos((u * 8.75 - 50) * (Math.PI / 180)));
    return o.worn * (0.16 + 0.75 * front ** 2 * (0.75 * bell((down - 0.12) / 0.16) + 0.6 * bell((down - 0.36) / 0.09)));
  };
  /** Pockets are cut across seat and leg, so both strips draw them by place. */
  const pockets = (x: number, y: number, z: number, into: Paint): void => {
    const side = Math.abs(x), below = o.rise - y;
    if (z > 0) {
      // The front pocket's mouth: from the band, a hand's breadth from the side seam, curving down to it.
      const u = (side - 0.092) / 0.072;
      if (u > -0.05 && u < 1.05) {
        const mouth = 0.04 + 0.07 * Math.max(0, u) ** 1.9;
        stitches(into, below - mouth - 0.003, t);
        stitches(into, below - mouth - 0.009, t);
        if (below < mouth) into.shade *= 0.93;
        into.raise -= 0.0009 * ramp(mouth, mouth - 0.004, below) * ramp(0.036, 0.042, below);
      }
      // The fly: its fold in the middle and the curve of stitches beside it.
      if (below < 0.19) {
        if (x > 0.002 && below > 0.04) stitches(into, (Math.hypot(x / 0.036, Math.max(0, below - 0.13) / 0.045) - 1) * 0.038, t * 0.7, 0.002);
        if (below > 0.036) seam(into, x + 0.002, 0.8 * ramp(0.19, 0.17, below));
      }
    } else if (side > 0.028 && side < 0.172) {
      // A back pocket: five sides, a hand deep.
      const u = (side - 0.099) / 0.066, top = 0.098, foot = top + 0.14 + 0.02 * (1 - Math.abs(u));
      const edge = Math.min((1 - Math.abs(u)) * 0.066, below - top, foot - below);
      if (edge > -0.006) {
        into.raise += 0.0011 * ramp(-0.0015, 0.0015, edge);
        into.shade *= 1 - 0.3 * bell((edge + 0.001) / 0.002);
        stitches(into, edge - 0.003, t);
        stitches(into, below - top - 0.012, below > top && Math.abs(u) < 1 ? t : 0);
      }
    }
  };
  return {
    seat: (row, col, cut, into) => {
      const below = o.rise - cut[1], turn = col / half;
      into.tint[1] = wear(Math.min(col, seat.cols - col), (row - seat.rows + 1) * 0.0155);
      if (below < 0.04) {
        // The band, its two rows of stitches, the loops and a button.
        into.raise += 0.0012 * ramp(0.0395, 0.037, below);
        stitches(into, below - 0.003, t);
        stitches(into, below - 0.034, t);
        for (const at of [0.2, 0.62, 1, 1.38, 1.8]) {
          const d = Math.abs(turn - at) * 0.5;
          into.raise += 0.0022 * ramp(0.0065, 0.005, d);
          into.shade *= 1 - 0.3 * bell((d - 0.0075) / 0.002);
        }
        const button = Math.hypot(cut[0], below - 0.018);
        if (cut[2] > 0) {
          into.raise += 0.0022 * ramp(0.0095, 0.0075, button);
          into.tint[0] = Math.max(into.tint[0], 0.7 * ramp(0.0095, 0.008, button));
        }
      } else seam(into, below - 0.041, 0.8);
      pockets(cut[0], cut[1], cut[2], into);
      // The outer seam, and the yoke behind that drops toward the middle.
      seam(into, (turn > 1 ? turn - 1.5 : turn - 0.5) * 0.5, below > 0.04 ? 0.7 : 0);
      if (cut[2] < 0) stitches(into, below - 0.062 - 0.03 * (1 - Math.min(1, Math.abs(cut[0]) / 0.16)), t);
      if (cut[2] < 0) seam(into, cut[0], below > 0.04 ? 0.7 : 0);
    },
    leg: (row, col, cut, into) => {
      const down = row * along, end = (leg.rows - 1 - row) * along;
      into.tint[1] = wear(col, down) + o.worn * 0.3 * bell(end / 0.006);
      const outer = Math.abs(col - 16) * 0.0145;
      seam(into, outer, 0.8);
      stitches(into, Math.abs(col - 36) * 0.0135 - 0.003, t * 0.7);
      seam(into, (col - 36) * 0.0135, 0.7);
      hemStitch(into, end, 0.013, t);
      if (down < 0.16) pockets(cut[0], cut[1], cut[2], into);
    },
  };
}

/** Plain trousers: a band, slanted pockets, a fly and a pressed crease down the front and back of each leg. */
export function chinoPaint(g: Garment, seat: Strip, leg: Strip, o: { rise: number; crease: number }): { readonly seat: Painter; readonly leg: Painter } {
  const along = rowStep(g, leg), half = seat.cols / 2;
  const pocket = (x: number, y: number, z: number, into: Paint): void => {
    const side = Math.abs(x), below = o.rise - y;
    if (z > 0 && below > 0.036 && below < 0.2) {
      const line = 0.118 + 0.32 * (below - 0.036);
      seam(into, side - line, 0.9);
    }
    if (z < 0 && Math.abs(below - 0.105) < 0.012 && side > 0.045 && side < 0.155) {
      seam(into, below - 0.103, 0.9);
      stitches(into, below - 0.111);
    }
    if (z > 0 && below > 0.036 && below < 0.19) seam(into, x + 0.002, 0.7);
  };
  return {
    seat: (_row, col, cut, into) => {
      const below = o.rise - cut[1], turn = col / half;
      if (below < 0.036) {
        into.raise += 0.0009 * ramp(0.036, 0.033, below);
        for (const at of [0.2, 0.62, 1, 1.38, 1.8]) into.raise += 0.0016 * ramp(0.0065, 0.005, Math.abs(turn - at) * 0.5);
      } else seam(into, below - 0.037, 0.7);
      pocket(cut[0], cut[1], cut[2], into);
      seam(into, (turn > 1 ? turn - 1.5 : turn - 0.5) * 0.5, below > 0.04 ? 0.5 : 0);
      if (cut[2] < 0) seam(into, cut[0], below > 0.04 ? 0.5 : 0);
    },
    leg: (row, col, cut, into) => {
      const down = row * along, end = (leg.rows - 1 - row) * along;
      seam(into, Math.abs(col - 16) * 0.0145, 0.5);
      seam(into, (col - 36) * 0.0135, 0.5);
      stitches(into, end - 0.03);
      if (down < 0.16) pocket(cut[0], cut[1], cut[2], into);
      const press = o.crease * ramp(0.1, 0.3, down);
      for (const at of [5.7, 26.3]) into.raise += 0.0016 * press * bell(((col - at) * 0.0145) / 0.004);
    },
  };
}

/** A skirt: its band, a zip behind and the hem. Its columns start behind. */
export function skirtPaint(g: Garment, strip: Strip, rise: number, print?: (round: number, up: number, panel: 0 | 1 | 2) => number): Painter {
  const down = rowStep(g, strip), half = strip.cols / 2;
  return (row, col, cut, into) => {
    const below = rise - cut[1], front = Math.abs(col - half) < half / 2, wide = 0.0125 + 0.007 * (row / strip.rows);
    if (print !== undefined) into.tint[0] = print((front ? col - half : col > half ? col - strip.cols : col) * wide, cut[1], front ? 0 : 1);
    if (below < 0.036) into.raise += 0.0011 * ramp(0.036, 0.034, below);
    else seam(into, below - 0.037, 0.8);
    if (cut[2] < 0 && below < 0.2) seam(into, cut[0], 0.8);
    seam(into, cut[2], below > 0.04 && Math.abs(cut[0]) > 0.1 ? 0.5 : 0);
    hemStitch(into, (strip.rows - 1 - row) * down, 0.02);
  };
}
