/**
 * Furniture of the Lehman Wing: its recorded chests, table and credenza, and the fittings interior-images.md #170 shows in gallery 956. The recorded pieces
 * follow their object pages (interior-images.md #172): the chests of walnut with a stepped lid, a carved front between mouldings and a gadrooned foot; the
 * table on two pairs of turned balusters joined by a stretcher; the credenza with canted ends and three panelled doors between narrow panels.
 * Every piece is built in metres against a run: its back on the run's line at s = 0 .. w, its front `d` out of it, standing on y0.
 */
import { skin, standing } from './lehman-finish.js';
import { FACE, type Fit } from './lehman-fit.js';
import { panel, turned, wrap } from './lehman-joinery.js';
import { Run, type Skin, type V3 } from './lehman-run.js';
import type { P2 } from './poly.js';

/** Where a piece stands: along its run from s0 to s1, from `back` to `front` out of it, on y0. */
export interface Spot {
  readonly run: Run;
  readonly s0: number;
  readonly s1: number;
  readonly back: number;
  readonly front: number;
  readonly y0: number;
}

/** A piece's woods: its body, its carved panels, and what its small mouldings are picked out in. */
export interface Woods {
  readonly body: Skin;
  readonly carved: Skin;
  readonly line: Skin;
  readonly gadroon: Skin;
}

export const WALNUT: Woods = { body: skin('wood', '#5e3f29', 1), carved: skin('panel', '#523522', 3), line: skin('wood', '#7a5434', 2), gadroon: skin('fluted', '#553725', 2) };
/** The dark chest under the main picture of 956, nearly black (#170). */
export const BLACK: Woods = { body: skin('wood', '#1d1a18', 3), carved: skin('panel', '#1b1816', 3), line: skin('wood', '#2c2723', 4), gadroon: skin('fluted', '#1e1a18', 2) };
export const GILDED: Woods = { body: skin('wood', '#4a3221', 1), carved: skin('panel', '#3d291b', 2), line: skin('gilt', '#a87a3a', 1), gadroon: skin('fluted', '#6b4a2a', 2) };

const NO_BACK = FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom;

/** A carved chest (cassone), `h` high: feet, a gadrooned foot, carved front and ends, a frieze and a stepped lid. */
export function chest(fit: Fit, { run, s0, s1, back, front, y0 }: Spot, h: number, woods: Woods, panels = 1): void {
  const y = (v: number): number => y0 + v * h;
  const [a, b, d] = [s0 + 0.075, s1 - 0.075, front - 0.075];
  for (const s of [s0 + 0.03, s1 - 0.19]) for (const [d0, d1] of [[back, back + 0.13], [front - 0.17, front - 0.02]] as const) {
    fit.box(run, s, s + 0.16, y0, y(0.12), d0, d1, woods.body, FACE.front | FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom);
  }
  // The core, whose front and ends the mouldings and panels cover; its back stays shut, since a chest can stand free.
  fit.box(run, a, b, y(0.12), y(0.965), back, d, woods.body, FACE.back | FACE.top | FACE.bottom);
  wrap(fit, run, a, b, d, [[0, y(0.12)], [0.06, y(0.12)], [0.066, y(0.165)], [0.03, y(0.185)], [0.03, y(0.2)], [0, y(0.2)]], woods.body, back);
  wrap(fit, run, a, b, d, [[0, y(0.2)], [0.02, y(0.2)], [0.055, y(0.27)], [0.06, y(0.33)], [0.036, y(0.385)], [0, y(0.39)]], woods.gadroon, back);
  const [p0, p1] = [y(0.39), y(0.735)];
  const wide = (b - a) / panels;
  for (let i = 0; i < panels; i++) panel(fit, run, [a + wide * i, a + wide * (i + 1), p0, p1], d, { s: a + wide * (i + 0.5), y: (p0 + p1) / 2, w: wide - 0.05, h: p1 - p0 - 0.03 }, woods.carved);
  for (const end of [new Run(run.plan(a, back), run.plan(a, d)), new Run(run.plan(b, d), run.plan(b, back))]) {
    panel(fit, end, [0, end.length, p0, p1], 0, { s: end.length / 2, y: (p0 + p1) / 2, w: end.length - 0.05, h: p1 - p0 - 0.03 }, woods.carved);
  }
  wrap(fit, run, a, b, d, [[0, y(0.735)], [0.018, y(0.735)], [0.03, y(0.765)], [0.03, y(0.8)], [0.068, y(0.825)], [0.072, y(0.86)], [0.045, y(0.875)], [0.045, y(0.9)], [0.012, y(0.945)], [0, y(0.965)]], (i) => (i === 2 ? woods.gadroon : i === 4 ? woods.line : woods.body), back);
}

/** An oblong table on two pairs of turned balusters, their feet joined by a low stretcher. */
export function balusterTable(fit: Fit, { run, s0, s1, back, front, y0 }: Spot, h: number, wood: Skin): void {
  const top = y0 + h;
  const mid = (back + front) / 2;
  fit.box(run, s0 + 0.03, s1 - 0.03, top - 0.075, top - 0.035, back + 0.03, front - 0.03, wood, FACE.front | FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom);
  fit.box(run, s0, s1, top - 0.035, top, back, front, wood);
  const reach = (front - back) / 2 - 0.2;
  const [foot, neck] = [y0 + 0.13, top - 0.15];
  const post: readonly P2[] = [[0.052, foot], [0.052, foot + 0.05], [0.03, foot + 0.07], [0.062, foot + 0.17], [0.05, foot + 0.24], [0.028, neck - 0.1], [0.05, neck - 0.05], [0.036, neck - 0.03], [0.055, neck]];
  for (const s of [s0 + 0.32, s1 - 0.32]) {
    fit.box(run, s - 0.05, s + 0.05, y0, y0 + 0.07, back + 0.06, front - 0.06, wood);
    fit.box(run, s - 0.042, s + 0.042, y0 + 0.07, foot, back + 0.12, front - 0.12, wood, FACE.front | FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom);
    fit.box(run, s - 0.045, s + 0.045, neck, top - 0.075, back + 0.09, front - 0.09, wood);
    for (const d of [mid - reach, mid + reach]) turned(fit, run, s, d, post, 8, wood, -Math.PI, Math.PI);
  }
  fit.box(run, s0 + 0.37, s1 - 0.37, y0 + 0.035, y0 + 0.095, mid - 0.055, mid + 0.055, wood, FACE.front | FACE.back | FACE.top | FACE.bottom);
}

/** A long cupboard with canted ends (208158): `doors` panelled doors with knobs between narrow panels, over a moulded base and under a moulded top. */
export function credenza(fit: Fit, { run, s0, s1, back, front, y0 }: Spot, h: number, wood: Skin, line: Skin, doors: number, cant: number): void {
  const top = y0 + h;
  const inset = 0.05;
  const [a, b, d] = [s0 + inset, s1 - inset, front - inset];
  const c = Math.max(0.001, cant);
  const outline = (o: number): P2[] => {
    const k = o * Math.tan(Math.PI / 8);
    return [run.plan(a - o, back), run.plan(b + o, back), run.plan(b + o, d - c + k), run.plan(b - c + k, d + o), run.plan(a + c - k, d + o), run.plan(a - o, d - c + k)];
  };
  const plan = (o: number): P2[] => {
    const pts = outline(o);
    return cant > 0 ? pts : [pts[0], pts[1], run.plan(b + o, d + o), run.plan(a - o, d + o)].map((p) => p ?? [0, 0]);
  };
  // The sides from the back on the left round the front to the back on the right, each with its front outward.
  const pts = plan(0);
  const order = cant > 0 ? [0, 5, 4, 3, 2, 1] : [0, 3, 2, 1];
  const sides = order.slice(1).map((k, i) => new Run(pts[order[i] ?? 0] ?? [0, 0], pts[k] ?? [0, 0]));
  const turn = cant > 0 ? -Math.tan(Math.PI / 8) : -1;
  const base: readonly P2[] = [[0, y0], [0.045, y0], [0.045, y0 + 0.1], [0.03, y0 + 0.125], [0.012, y0 + 0.14], [0, y0 + 0.15]];
  const cap: readonly P2[] = [[0, top - 0.11], [0.012, top - 0.1], [0.016, top - 0.07], [0.036, top - 0.05], [0.05, top - 0.04], [0.05, top], [0, top]];
  const plain = { ...skin('panel', '#000000', 0), rgb: wood.rgb };
  sides.forEach((side, i) => {
    const cut: [number, number] = [i === 0 ? 0 : turn, i === sides.length - 1 ? 0 : turn];
    fit.moulding(side, 0, side.length, base, wood, cut);
    fit.moulding(side, 0, side.length, cap, (k) => (k === 2 ? line : wood), cut);
    const [p0, p1] = [y0 + 0.15, top - 0.11];
    const at = (from: number, to: number, w: number): void => {
      panel(fit, side, [from, to, p0, p1], 0, { s: (from + to) / 2, y: (p0 + p1) / 2, w, h: p1 - p0 - 0.09 }, plain);
    };
    const l = side.length;
    if (i !== (sides.length - 1) / 2) {
      at(0, l, l - 0.1);
      return;
    }
    // The front: narrow, wide, narrow, wide ... narrow.
    const slim = Math.min(0.24, l / (3.6 * doors));
    const door = (l - slim * (doors + 1)) / doors;
    for (let k = 0; k <= doors; k++) at(k * (slim + door), k * (slim + door) + slim, slim - 0.08);
    for (let k = 0; k < doors; k++) {
      const from = slim + k * (slim + door);
      at(from, from + door, door - 0.12);
      fit.box(side, from + door - 0.06, from + door - 0.03, (p0 + p1) / 2, (p0 + p1) / 2 + 0.03, 0, 0.028, line, NO_BACK);
    }
  });
  fit.plate(pts, [], y0, top, wood, wood, null, [run.ux, run.uz]);
  const [r0, r1] = [run.plan(a, back), run.plan(b, back)];
  fit.quad([r1[0], y0, r1[1]], [r0[0], y0, r0[1]], [r0[0], top, r0[1]], [r1[0], top, r1[1]], wood, [0, 0], [b - a, 0], [b - a, h], [0, h]);
}

/** A sloping label on a thin post (#170). */
export function labelStand(fit: Fit, run: Run, s: number, d: number, y0: number, wide = 0.34): void {
  const metal = skin('bronze', '#4c4740', 1);
  const y = y0 + 0.86;
  fit.box(run, s - 0.008, s + 0.008, y0 + 0.012, y - 0.02, d - 0.008, d + 0.008, metal);
  fit.box(run, s - 0.09, s + 0.09, y0, y0 + 0.012, d - 0.09, d + 0.09, metal);
  const p = (x: number, out: number, up: number): [number, number, number] => {
    const [px, , pz] = run.at(s + x, 0, d + out);
    return [px, y + up, pz];
  };
  const h = wide / 2;
  // The printed card is the top of a thin metal tray: near left, near right, far right, far left.
  const under: readonly [V3, V3, V3, V3] = [p(-h, 0.11, -0.035), p(h, 0.11, -0.035), p(h, -0.11, 0.055), p(-h, -0.11, 0.055)];
  const over = under.map(([x, v, z]): V3 => [x, v + 0.012, z]);
  const top = (i: number): V3 => over[i % 4] ?? under[0];
  fit.quad(top(0), top(1), top(2), top(3), skin('card', '#dcd7cb'), [-h, -0.119], [h, -0.119], [h, 0.119], [-h, 0.119]);
  fit.quad(under[3], under[2], under[1], under[0], metal, [0, 0], [wide, 0], [wide, 0.24], [0, 0.24]);
  under.forEach((q, i) => { fit.quad(q, under[(i + 1) % 4] ?? q, top(i + 1), top(i), metal, [0, 0], [wide, 0], [wide, 0.012], [0, 0.012]); });
}

/** A chair of the house: a plank seat on turned legs, a high carved back (a choice). */
export function chair(fit: Fit, { run, s0, s1, back, front, y0 }: Spot, woods: Woods, cushion: Skin): void {
  const seat = y0 + 0.44;
  const leg = standing(woods.body);
  for (const s of [s0 + 0.03, s1 - 0.03]) {
    fit.box(run, s - 0.022, s + 0.022, y0, seat, front - 0.05, front - 0.006, leg);
    fit.box(run, s - 0.022, s + 0.022, y0, seat + 0.72, back, back + 0.044, leg);
    fit.box(run, s - 0.014, s + 0.014, y0 + 0.13, y0 + 0.17, back + 0.044, front - 0.05, woods.body, FACE.left | FACE.right | FACE.top | FACE.bottom);
  }
  fit.box(run, s0, s1, seat, seat + 0.03, back + 0.044, front, woods.body);
  fit.box(run, s0 + 0.03, s1 - 0.03, seat + 0.03, seat + 0.085, back + 0.06, front - 0.02, cushion);
  fit.box(run, s0 + 0.052, s1 - 0.052, seat + 0.24, seat + 0.7, back + 0.006, back + 0.036, woods.body, FACE.back | FACE.top | FACE.bottom);
  panel(fit, run, [s0 + 0.052, s1 - 0.052, seat + 0.24, seat + 0.7], back + 0.036, { s: (s0 + s1) / 2, y: seat + 0.47, w: s1 - s0 - 0.13, h: 0.42 }, woods.carved);
}

/** A museum bench for visitors: a padded seat on a plain wooden frame (a choice; #30's seats are folding chairs). */
export function bench(fit: Fit, { run, s0, s1, back, front, y0 }: Spot, wood: Skin, pad: Skin): void {
  fit.box(run, s0, s1, y0 + 0.33, y0 + 0.445, back, front, pad);
  fit.box(run, s0 + 0.02, s1 - 0.02, y0 + 0.27, y0 + 0.33, back + 0.02, front - 0.02, wood);
  for (const s of [s0 + 0.12, s1 - 0.18]) fit.box(run, s, s + 0.06, y0, y0 + 0.27, back + 0.05, front - 0.05, wood);
}

/** A low stand of dark board that lifts a chest off the floor (#170: about 0.17 m). */
export function stand(fit: Fit, { run, s0, s1, back, front, y0 }: Spot, h: number, wood: Skin): void {
  fit.box(run, s0, s1, y0, y0 + h, back, front, wood, NO_BACK & ~FACE.top);
  // Its top lies in the shade of what stands on it, matt and darker.
  fit.box(run, s0, s1, y0, y0 + h, back, front, { ...skin('carpet', '#000000'), rgb: [wood.rgb[0] * 0.5, wood.rgb[1] * 0.5, wood.rgb[2] * 0.5] }, FACE.top);
}
