/**
 * The ironwork of the Valladolid choir screen's lowest tier beside its balusters (./choir-screen.ts), read off docs/research/interior-images.md #29 and
 * #P8, its forms on the first at full size, its colours on the second: the lace panels at the top of its two wide bays; the gate's arched head and the scrollwork in its corners; the railings on the
 * base's low walls, half of each, x from 0 on; and the gate standing open, whole, its two leaves not being alike.
 */
import { Matrix4 } from 'three';

import { Pen } from '../mmw/armor-mesh.js';
import type { P2, P3 } from '../mmw/armor-mesh.js';
import { LACE_FOOT, turnedBar } from './choir-bars.js';
import { BLACK, flower, GILT, IRON, leaf, mark, RIB, scroll, WORN } from './choir-metal.js';

const slide = (x: number, z = 0): Matrix4 => new Matrix4().makeTranslation(x, 0, z);

/** A lace unit's strand on one side of its stem, out from the stem and up from the panel's middle rail: a curl, a waist, a cusp and a volute. */
const STRAND: readonly P2[] = [[0.069, 0.041], [0.07, 0.016], [0.046, 0.009], [0.02, 0.028], [0.013, 0.08], [0.022, 0.133], [0.047, 0.169], [0.079, 0.189], [0.074, 0.213], [0.098, 0.25], [0.115, 0.297], [0.098, 0.336], [0.06, 0.344], [0.034, 0.319], [0.044, 0.288], [0.068, 0.292]];
/** What stands on the rail between two units: half of an eye drawn to a point, and a curl. */
const EYE: readonly P2[] = [[0, 0.04], [0.021, 0.085], [0.017, 0.115], [0, 0.158]];
const SPRIG: readonly P2[] = [[0, 0.02], [0.03, 0.05], [0.056, 0.078], [0.04, 0.095], [0.032, 0.08]];

/** The lace panel between the posts at 2.50 and 4.43 m: a row of seven units over its rail and their image under it. */
export function lace(pen: Pen): void {
  const [x0, x1, rail, first, pitch] = [2.53, 4.4, 4.052, 2.672, 0.2615];
  pen.use(IRON).box(x0 + 0.03, rail - 0.01, -0.01, x1 - 0.03, rail + 0.01, 0.01);
  const [unit, between] = [new Pen().use(IRON), new Pen().use(IRON)];
  unit.twin(() => { scroll(unit, STRAND, [0.011, 0.012, 0.014, 0.014, 0.011], [], 0, 0, 9); });
  leaf(unit.use(RIB), 0, 0.115, Math.PI / 2, 0.12, 0.05);
  between.twin(() => {
    scroll(between, EYE, [0.01, 0.012, 0.01], [], 0, 0, 9);
    scroll(between, SPRIG, [0.01, 0.011], [], 0, 0, 9);
  });
  flower(between.use(GILT), 0, 0.312, 0.026, 4, 0.006, 0, true);
  pen.twin(() => {
    for (let k = 0; k < 7; k += 1) {
      pen.join(unit, new Matrix4().setPosition(first + k * pitch, rail, 0));
      if (k < 6) pen.join(between, new Matrix4().setPosition(first + (k + 0.5) * pitch, rail, 0));
    }
  }, 'y', rail);
  // The bar at its foot: a pair of strokes and a lozenge by turns, one over each baluster, and a shell in the middle.
  pen.use(BLACK).box(x0, LACE_FOOT, -0.03, x1, LACE_FOOT + 0.077, 0.03);
  pen.use(GILT);
  const bars = Array.from({ length: 10 }, (_, k) => 2.5 + ((4.43 - 2.5) * (k + 1)) / 11);
  for (const z of [-0.033, 0.033]) {
    bars.forEach((x, k) => {
      if (k % 2 === (k < 5 ? 1 : 0)) mark(pen, x, LACE_FOOT + 0.038, 0.11, 0.05, z, true);
      else for (const o of [-0.016, 0.016]) mark(pen, x + o, LACE_FOOT + 0.038, 0.012, 0.055, z);
    });
    for (const a of [-2.5, -2.03, -1.57, -1.1, -0.64]) leaf(pen, 3.465, LACE_FOOT + 0.045, a, 0.1, 0.034, 0, 1.3 * z);
  }
}

/** Half of the gate's head, from the shell at its crown down to the bracket, and the bracket to its curl on the post. */
const ARCH: readonly P2[] = [[0, 4.39], [0.135, 4.379], [0.299, 4.338], [0.486, 4.256], [0.626, 4.145], [0.766, 4.005], [0.86, 3.83]];
const BRACKET: readonly P2[] = [[0.83, 3.85], [0.93, 3.845], [1.012, 3.842], [1.058, 3.76], [1.09, 3.707], [1.198, 3.69], [1.245, 3.643], [1.234, 3.59], [1.187, 3.585], [1.175, 3.614]];
/** The corner's two great scrolls, side by side from the frieze round into a flower. */
const OUTER: readonly P2[] = [[1.134, 4.415], [1.175, 4.286], [1.22, 4.192], [1.216, 4.087], [1.175, 3.98], [1.093, 3.912], [1.0, 3.898], [0.895, 3.935], [0.801, 4.029], [0.745, 4.12], [0.72, 4.21], [0.68, 4.26], [0.645, 4.24]];
const INNER: readonly P2[] = [[1.07, 4.415], [1.085, 4.344], [1.134, 4.25], [1.152, 4.169], [1.14, 4.075], [1.093, 4.005], [1.012, 3.97], [0.93, 4.005], [0.889, 4.075], [0.912, 4.145], [0.977, 4.169], [1.02, 4.13]];

export function gateHead(pen: Pen): void {
  const thick = 0.03;
  for (const [line, width] of [[ARCH, 0.06], [BRACKET, 0.066]] as const) {
    pen.use(BLACK);
    pen.twin(() => { scroll(pen, line, [width, width, width], [], 0.001, thick, 0.5); }, 'z');
    // Its two edges, seen from below and from above.
    line.forEach(([ax, ay], k) => {
      const next = line[k + 1];
      if (next === undefined) return;
      const [bx, by] = next;
      const l = Math.hypot(bx - ax, by - ay);
      const [nx, ny] = [(((by - ay) / l) * width) / 2, ((-(bx - ax) / l) * width) / 2];
      for (const s of [-1, 1]) pen.face([[ax + s * nx, ay + s * ny, s * thick], [ax + s * nx, ay + s * ny, -s * thick], [bx + s * nx, by + s * ny, -s * thick], [bx + s * nx, by + s * ny, s * thick]]);
    });
  }
  // A garland of laurel up the arch, leaf over leaf, and a gilt strap on the bracket.
  pen.twin(() => {
    const z = thick + 0.004;
    pen.use(GILT);
    for (let k = 0; k < 13; k += 1) {
      const t = 0.3 + (k * 5.6) / 13;
      const [i, f] = [Math.floor(t), t - Math.floor(t)];
      const [a, b] = [ARCH[i] ?? [0, 0], ARCH[i + 1] ?? [0, 0]];
      leaf(pen, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI, 0.085, 0.045, 0, z);
    }
    scroll(pen, BRACKET, [0.02, 0.034, 0.036, 0.03, 0.02], [], 0, z, 0.8);
    for (const a of [-2.7, -2.13, -1.57, -1, -0.44]) leaf(pen, 0, 4.385, a, 0.11, 0.05, 0, 1.3 * z);
  }, 'z');
  pen.use(GILT);
  scroll(pen, OUTER, [0.016, 0.024, 0.028, 0.028, 0.026, 0.018, 0.014], [[0.13, -1, 0.09], [0.24, -1, 0.1], [0.36, -1, 0.09], [0.5, 1, 0.1], [0.62, 1, 0.09], [0.72, -1, 0.07], [0.84, 1, 0.09]], 0.25, 0, 0.9);
  scroll(pen, INNER, [0.014, 0.022, 0.026, 0.026, 0.02], [[0.12, 1, 0.09], [0.24, 1, 0.1], [0.36, 1, 0.1], [0.5, 1, 0.09], [0.62, 1, 0.08], [0.75, 1, 0.07]], 0.25, 0, 0.9);
  for (const z of [-0.007, 0.007]) flower(pen, 0.965, 4.075, 0.066, 7, 1.7 * z, z);
  // Small curls hung in pairs along the frieze, and a few that fill the corner by the post.
  const curl: readonly P2[] = [[0.002, 0], [0.012, 0.035], [0.042, 0.042], [0.062, 0.018], [0.05, -0.01], [0.026, -0.008]];
  pen.use(WORN);
  for (const [x, y] of [[0.964, 4.375], [0.79, 4.372], [0.6, 4.375], [0.42, 4.385]] as const) pen.twin(() => { scroll(pen, curl.map(([u, v]): P2 => [x + u, y + v * 0.9]), [0.01, 0.012, 0.01], [], 0, 0, 9); }, 'x', x);
  for (const [x, y, s] of [[1.18, 3.88, 1], [1.215, 3.96, -1], [1.14, 3.82, 1]] as const) scroll(pen, curl.map(([u, v]): P2 => [x + s * (u - 0.03), y + v * 1.2]), [0.01, 0.012, 0.01], [], 0, 0, 9);
  leaf(pen, 0.964, 4.375, -Math.PI / 2, 0.12, 0.05);
}

/** The railing on the low wall between 2.62 and 4.37 m: small turned bars between facing curls, under a rail set with lozenges. */
export function railing(pen: Pen): void {
  const [x0, x1, y0, y1, bars] = [2.66, 4.33, 0.44, 0.98, 10];
  pen.use(IRON);
  pen.box(x0, y1 - 0.075, -0.025, x1, y1, 0.025);
  pen.box(x0, y0 + 0.03, -0.012, x1, y0 + 0.055, 0.012);
  for (const x of [x0, x1]) pen.box(x - 0.015, y0, -0.02, x + 0.015, y1, 0.02, 'yY');
  const pitch = (x1 - x0) / bars;
  const [bar, curls] = [new Pen().use(IRON), new Pen().use(IRON)];
  bar.lathe([[0.013, y0 + 0.05], [0.013, y1 - 0.07]], 4, 100);
  bar.use(WORN).lathe([[0.013, 0.62], [0.032, 0.74], [0.013, 0.84]], 4, 100);
  curls.twin(() => { scroll(curls, [[0.02, 0.52], [0.055, 0.57], [0.018, 0.71], [0.058, 0.85], [0.025, 0.87]], [0.012, 0.012], [], 0, 0, 1.5); });
  for (let k = 0; k < bars; k += 1) {
    pen.join(bar, slide(x0 + (k + 0.5) * pitch));
    if (k > 0) pen.join(curls, slide(x0 + k * pitch));
  }
  pen.use(GILT);
  for (const z of [-0.029, 0.029]) for (let k = 0; k < 4; k += 1) mark(pen, x0 + (k + 0.5) * ((x1 - x0) / 4), y1 - 0.037, 0.09, 0.04, z, true);
}

/** Half the gate's clear width between its iron jambs, about 1.03 m in #29. */
export const GATE_CLEAR = 1.03;
/** The gate's post, and how far behind the screen's plane its leaves stand folded. */
const POST = 1.31;
const LEAF_OFF = 0.1;
/** A leaf's top rail, out from its post's axis, and its bars' places: #29, where the rail levels off 0.15 m under the frieze. */
const LEAF_TOP: readonly P2[] = [[-0.03, 3.8], [0.02, 3.92], [0.08, 4.0], [0.16, 4.08], [0.29, 4.18], [0.42, 4.235], [0.62, 4.26]];
const LEAF_BARS = [0.15, 0.24, 0.42, 0.53] as const;

/**
 * The gate standing open, whole: beside each post two bars on an iron cage that stands on the base's plinth step, under the bracket of the head; and the two
 * leaves folded back against the west face, as #29 and #P8 show them. The north leaf alone has a rail 1.6 m up with a lock box on it.
 */
export function gate(pen: Pen): void {
  pen.twin(() => {
    for (const x of [1.06, 1.185]) pen.with(slide(x), () => { turnedBar(pen, 0.98, x < 1.1 ? 3.73 : 3.66); });
    pen.use(IRON);
    pen.box(GATE_CLEAR, 0.46, -0.025, 1.23, 0.485, 0.025);
    pen.box(GATE_CLEAR, 0.955, -0.03, 1.23, 0.985, 0.03);
    pen.box(GATE_CLEAR, 0.44, -0.02, GATE_CLEAR + 0.03, 0.96, 0.02, 'yY');
    pen.box(1.2, 0.44, -0.02, 1.23, 0.96, 0.02, 'yY');
    const cage: readonly P2[] = [[1.12, 0.52], [1.17, 0.56], [1.145, 0.66], [1.125, 0.72], [1.16, 0.8], [1.175, 0.88], [1.13, 0.9]];
    pen.twin(() => { scroll(pen, cage, [0.014, 0.014], [], 0, 0, 1); }, 'x', 1.12);
    const top = LEAF_TOP.map(([u, y]): P3 => [POST + u, y, -LEAF_OFF]);
    pen.tube(top, 0.018, 4);
    for (const u of LEAF_BARS) {
      const over = LEAF_TOP.find(([v]) => v >= u) ?? [u, 4.26];
      pen.with(slide(POST + u, -LEAF_OFF), () => { turnedBar(pen, 0.985, over[1] - 0.01); });
    }
    pen.use(IRON);
    pen.box(POST + 0.06, 0.985, -LEAF_OFF - 0.015, POST + 0.57, 1.02, -LEAF_OFF + 0.015);
  });
  pen.box(POST + 0.06, 1.585, -LEAF_OFF - 0.018, POST + 0.55, 1.62, -LEAF_OFF + 0.018);
  pen.box(POST + 0.37, 1.36, -LEAF_OFF - 0.05, POST + 0.49, 1.6, -LEAF_OFF + 0.03);
}
