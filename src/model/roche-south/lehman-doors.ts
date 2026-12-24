/**
 * Doorways of the Lehman rooms. The rich one follows the door from gallery 956 to 957 in interior-images.md #170: a carved gilt strip round the opening,
 * then on each side a dark board with a fluted half column, gilt fillets on green-black over a lower third of filled gilt flutes, on a panelled pedestal
 * about 0.85 m high. The photograph ends below the head, so the capital and the entablature are choices in the same style.
 */
import { skin, standing } from './lehman-finish.js';
import { FACE, type Fit } from './lehman-fit.js';
import { casing, panel, turned, wrap } from './lehman-joinery.js';
import { ROOM_FLOOR_Y } from './lehman-room-plan.js';
import { Run, type Skin } from './lehman-run.js';
import type { P2 } from './poly.js';

const F = ROOM_FLOOR_Y;

const PLAIN: readonly P2[] = [[0, 0], [0, 0.025], [0.05, 0.025], [0.056, 0.036], [0.105, 0.04], [0.115, 0.058], [0.145, 0.058], [0.145, 0]];

/** A moulded architrave. */
export function doorCase(fit: Fit, run: Run, s0: number, s1: number, top: number, wood: Skin): void {
  casing(fit, run, s0, s1, F, top, PLAIN, wood);
}

const board = skin('wood', '#2d2a22', 6);
const greenBlack = skin('fluted', '#26302a', 0);
const filled = skin('fluted', '#7c5a30', 1);
const giltWood = skin('gilt', '#a87a3a', 1);
const leafStrip = skin('ornament', '#c0924a', 1);
const frieze = skin('ornament', '#b98a45', 3);
const acanthus = skin('fluted', '#b98a45', 1);
const pedestalWood = skin('wood', '#54482f', 7);
const carved = skin('panel', '#4f4530', 2);

/** How much wall a rich doorway takes each side of its opening. */
export const RICH_WIDTH = 0.54;
const PEDESTAL = { from: 0.08, to: 0.5, out: 0.3, high: 0.86 } as const;
const COLUMN = { at: 0.29, radius: 0.112, foot: F + 0.985, third: F + 1.6, neck: F + 2.66, top: F + 2.95 } as const;
const BACK = 0.045;
const HEAD: readonly P2[] = (() => {
  const y = COLUMN.top;
  return [[0, y], [0.15, y], [0.15, y + 0.06], [0.16, y + 0.06], [0.16, y + 0.12], [0.185, y + 0.145], [0.15, y + 0.155], [0.15, y + 0.3], [0.19, y + 0.325], [0.27, y + 0.35], [0.27, y + 0.39], [0.31, y + 0.43], [0, y + 0.43]] as const;
})();

export function richDoorCase(fit: Fit, run: Run, s0: number, s1: number, top: number): void {
  casing(fit, run, s0, s1, F, top, [[0, 0], [0, 0.035], [0.012, 0.052], [0.052, 0.052], [0.064, 0.035], [0.064, 0]], (i) => (i === 2 ? leafStrip : giltWood));
  const head = top + 0.064;
  fit.box(run, s0 - 0.064, s1 + 0.064, head, COLUMN.top, 0, BACK, board, FACE.front | FACE.top | FACE.bottom);
  for (const [edge, way] of [[s0, -1], [s1, 1]] as const) {
    const span = (x0: number, x1: number): [number, number] => (way < 0 ? [edge - x1, edge - x0] : [edge + x0, edge + x1]);
    const [b0, b1] = span(0.064, RICH_WIDTH);
    fit.box(run, b0, b1, F, COLUMN.top, 0, BACK, standing(board), FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom);
    const [p0, p1] = span(PEDESTAL.from, PEDESTAL.to);
    const high = F + PEDESTAL.high;
    const mid = F + 0.49;
    // The pedestal's three faces carry their panels; mouldings wrap its foot and its cap.
    panel(fit, run, [p0, p1, F, high], PEDESTAL.out, { s: (p0 + p1) / 2, y: mid, w: p1 - p0 - 0.09, h: 0.46 }, carved);
    const cheek = PEDESTAL.out - BACK;
    const left = run.at(p0, 0, BACK);
    const right = run.at(p1, 0, PEDESTAL.out);
    panel(fit, turnedRun(run, left, -1, cheek), [0, cheek, F, high], 0, { s: cheek / 2, y: mid, w: cheek - 0.08, h: 0.46 }, carved);
    panel(fit, turnedRun(run, right, 1, cheek), [0, cheek, F, high], 0, { s: cheek / 2, y: mid, w: cheek - 0.08, h: 0.46 }, carved);
    fit.box(run, p0, p1, F, high, BACK, PEDESTAL.out, pedestalWood, FACE.top | FACE.bottom);
    wrap(fit, run, p0, p1, PEDESTAL.out, [[0, F], [0.045, F], [0.045, F + 0.11], [0.03, F + 0.135], [0.018, F + 0.175], [0, F + 0.19]], pedestalWood, BACK);
    wrap(fit, run, p0, p1, PEDESTAL.out, [[0, high - 0.09], [0.014, high - 0.085], [0.02, high - 0.05], [0.044, high - 0.03], [0.044, high], [0, high]], (i) => (i === 1 ? giltWood : pedestalWood), BACK);
    const [c0, c1] = span(COLUMN.at - 0.15, COLUMN.at + 0.15);
    const s = (c0 + c1) / 2;
    const r = COLUMN.radius;
    turned(fit, run, s, BACK, [[0.15, high], [0.15, high + 0.05], [0.158, high + 0.07], [0.146, high + 0.092], [0.127, high + 0.1], [0.135, high + 0.115], [r, COLUMN.foot]], 8, board);
    turned(fit, run, s, BACK, [[r, COLUMN.foot], [r, COLUMN.third], [r * 0.88, COLUMN.neck]], 8, (i) => (i === 0 ? filled : greenBlack));
    turned(fit, run, s, BACK, [[r * 0.88, COLUMN.neck], [r * 1.06, COLUMN.neck + 0.02], [r * 0.95, COLUMN.neck + 0.04], [r * 1.12, COLUMN.neck + 0.17], [r * 1.45, COLUMN.top - 0.045]], 8, (i) => (i < 2 ? giltWood : acanthus));
    fit.box(run, c0 + 0.01, c1 - 0.01, COLUMN.top - 0.045, COLUMN.top, BACK, BACK + 0.155, giltWood, FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom);
  }
  wrap(fit, run, s0 - RICH_WIDTH, s1 + RICH_WIDTH, BACK, HEAD, (i) => (i === 6 ? frieze : i === 4 || i === 9 ? giltWood : board));
  fit.box(run, s0 - RICH_WIDTH, s1 + RICH_WIDTH, COLUMN.top, COLUMN.top + 0.43, 0, BACK, board, FACE.top | FACE.bottom);
}

/** The run of a block's side face: from the wall out on its left side (−1), from its front corner back to the wall on its right (1). */
function turnedRun(run: Run, from: readonly [number, number, number], way: 1 | -1, length: number): Run {
  const out: P2 = [-run.uz, run.ux];
  const k = way < 0 ? length : -length;
  return new Run([from[0], from[2]], [from[0] + out[0] * k, from[2] + out[1] * k]);
}
