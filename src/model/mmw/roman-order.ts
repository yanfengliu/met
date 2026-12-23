/**
 * The Roman court's two entablatures, inside the ring of its columns. Sizes from photograph #113 (./roman-plan.ts): the lower one's plain architrave under a
 * taenia, a frieze with shallow triglyphs, one over each column and four between, dentils, and a cornice that projects three quarters of a metre; the upper
 * one's three fasciae, plain frieze and dentils. In a profile d runs from the column axes into the court and y up from the capitals.
 */
import { ProfilePen } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import type { Painted } from './roman-paint.js';
import { TONE } from './roman-paint.js';
import { BAY_Z, COLUMN_LINE, DORIC_Y, IONIC_Y, LOWER_ENTABLATURE, LOWER_FACE, ROW_X, UPPER_ENTABLATURE, UPPER_FACE, WALL_FACE } from './roman-plan.js';
import { inwardLoop } from './shapes.js';

const [X0, Z0, X1, Z1] = COLUMN_LINE;

/** One side of the ring: a box from `a0` to `a1` along the wall (a world x or z) and from `o0` to `o1` into the court from the column axes. */
export interface Side {
  readonly from: number;
  readonly to: number;
  /** The columns' places along it. */
  readonly stops: readonly number[];
  readonly box: (into: Painted, colour: string, work: 'limestone' | 'plaster' | 'metal', a0: number, a1: number, y0: number, y1: number, o0: number, o1: number, skip?: readonly string[]) => void;
  /** World x and z of a place along the side, `out` into the court. */
  readonly at: (along: number, out: number) => readonly [number, number];
  /** Which way the court lies: the turn about +Y that brings +Z there. */
  readonly turn: number;
}

const along = (fixed: number, inward: 1 | -1, isX: boolean): Side['at'] => (a, o) => (isX ? [a, fixed + inward * o] : [fixed + inward * o, a]);

function side(isX: boolean, inward: 1 | -1): Side {
  const fixed = isX ? (inward > 0 ? Z0 : Z1) : inward > 0 ? X0 : X1;
  const at = along(fixed, inward, isX);
  // The face against the wall is never seen.
  const hidden = isX ? (inward > 0 ? '-z' : '+z') : inward > 0 ? '-x' : '+x';
  return {
    from: isX ? X0 : Z0,
    to: isX ? X1 : Z1,
    stops: isX ? ROW_X : BAY_Z,
    at,
    turn: isX ? (inward > 0 ? 0 : Math.PI) : inward > 0 ? Math.PI / 2 : -Math.PI / 2,
    box: (into, colour, work, a0, a1, y0, y1, o0, o1, skip = []) => {
      const [xa, za] = at(a0, o0);
      const [xb, zb] = at(a1, o1);
      into.box(colour, work, xa, y0, za, xb, y1, zb, [hidden, ...skip]);
    },
  };
}

/** West, east, south and north. */
export const SIDES: readonly Side[] = [side(true, 1), side(true, -1), side(false, 1), side(false, -1)];

/** Even steps from `from` to `to`, as near `pitch` as a whole number of them allows. */
function steps(from: number, to: number, pitch: number): number[] {
  const n = Math.max(1, Math.round((to - from) / pitch));
  return Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n);
}

function dentils(into: Painted, colour: string, y0: number, y1: number, back: number, front: number, wide: number, pitch: number): void {
  for (const s of SIDES) {
    // The rows meet in the corners, dentil face to dentil face.
    for (const a of steps(s.from + front, s.to - front, pitch)) s.box(into, colour, 'limestone', a - wide / 2, a + wide / 2, y0, y1, back, front);
  }
}

/** The entablature on the Doric columns, with the sunk panel in the soffit from column to column that holds a lighting track. */
export function lowerEntablature(into: Painted): void {
  const f = LOWER_FACE;
  const profile = new ProfilePen(-f, 0)
    .to(-0.16, 0).to(-0.16, 0.05).to(0.16, 0.05).to(0.16, 0)
    .to(f, 0).to(f, 0.36).to(f + 0.045, 0.36).to(f + 0.045, 0.4).to(f, 0.4)
    .to(f, 1.11).to(f + 0.03, 1.11).to(f + 0.03, 1.15).to(f + 0.05, 1.15).to(f + 0.05, 1.31)
    .quarter(0.11, 0.04, true, 3)
    .to(f + 0.57, 1.35).to(f + 0.57, 1.27).to(f + 0.62, 1.27).to(f + 0.62, 1.44)
    .to(f + 0.645, 1.45).cyma(0.105, 0.125, 'recta', 3).to(f + 0.75, LOWER_ENTABLATURE).to(-f, LOWER_ENTABLATURE).close();
  sweepInto(into.b, profile, inwardLoop(COLUMN_LINE, DORIC_Y), { closed: true });
  into.as(TONE.limestone, 'limestone');
  dentils(into, TONE.limestone, DORIC_Y + 1.16, DORIC_Y + 1.3, f + 0.05, f + 0.145, 0.1, 0.16);
  for (const s of SIDES) {
    const places = s.stops.slice(0, -1).flatMap((from, i) => {
      const to = s.stops[i + 1] ?? from;
      return [0, 1, 2, 3, 4].map((k) => from + ((to - from) * k) / 5);
    });
    for (const a of places) {
      if (a - s.from < f + 0.2 || s.to - a < f + 0.2) continue;
      const block = (a0: number, a1: number, y0: number, y1: number, o0: number, o1: number): void => {
        s.box(into, TONE.limestone, 'limestone', a + a0, a + a1, DORIC_Y + y0, DORIC_Y + y1, f + o0, f + o1);
      };
      // The triglyph's three bars under its cap, the regula under the taenia with six drops, and the mutule in the cornice's soffit.
      for (const x of [-0.13, 0, 0.13]) block(x - 0.043, x + 0.043, 0.4, 1.03, 0, 0.028);
      block(-0.19, 0.19, 1.03, 1.11, 0, 0.036);
      block(-0.19, 0.19, 0.325, 0.36, 0, 0.036);
      for (let k = 0; k < 6; k += 1) block(-0.1735 + 0.064 * k, -0.1465 + 0.064 * k, 0.285, 0.325, 0.004, 0.032);
      block(-0.19, 0.19, 1.325, 1.35, 0.19, 0.53);
    }
  }
}

/** The entablature on the Ionic columns: its back is the wall. */
export function upperEntablature(into: Painted): void {
  const f = UPPER_FACE;
  const profile = new ProfilePen(-WALL_FACE, 0)
    .to(f - 0.03, 0).to(f - 0.03, 0.1).to(f - 0.013, 0.1).to(f - 0.013, 0.21).to(f + 0.004, 0.21).to(f + 0.004, 0.285)
    .to(f + 0.04, 0.31).to(f + 0.04, 0.33).to(f, 0.33)
    .to(f, 0.85).quarter(0.035, 0.06, true, 2).to(f + 0.04, 0.92).to(f + 0.04, 1.06)
    .quarter(0.09, 0.05, true, 3).to(f + 0.4, 1.11).to(f + 0.4, 1.06).to(f + 0.44, 1.06).to(f + 0.44, 1.2)
    .to(f + 0.455, 1.21).cyma(0.1, 0.13, 'recta', 3).to(f + 0.555, UPPER_ENTABLATURE).to(-WALL_FACE, UPPER_ENTABLATURE).close();
  sweepInto(into.b, profile, inwardLoop(COLUMN_LINE, IONIC_Y), { closed: true });
  into.as(TONE.upperStone, 'limestone');
  dentils(into, TONE.upperStone, IONIC_Y + 0.93, IONIC_Y + 1.05, f + 0.04, f + 0.115, 0.08, 0.135);
}

/** A straight beam with the lower architrave on both faces, over the pairs of columns in the end openings: from x to x and z to z, up to `top`. */
export function endBeam(into: Painted, x: number, z0: number, z1: number, top: number): void {
  const f = LOWER_FACE;
  const h = top - DORIC_Y;
  const pen = new ProfilePen(-f, 0).to(f, 0).to(f, 0.36).to(f + 0.045, 0.36).to(f + 0.045, 0.4).to(f, 0.4).to(f, h).to(-f, h).to(-f, 0.4).to(-f - 0.045, 0.4).to(-f - 0.045, 0.36).to(-f, 0.36);
  sweepInto(into.b, pen.close(), [[x, DORIC_Y, z1], [x, DORIC_Y, z0]]);
  into.as(TONE.limestone, 'limestone');
}
