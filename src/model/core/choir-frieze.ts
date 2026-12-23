/**
 * The three friezes that tie the Valladolid choir screen's balusters together (./choir-screen.ts), read off docs/research/interior-images.md #29 and #P8,
 * their forms on the first at full size (213 px to the metre), their colours on the second: each a gilt moulding, a black band set with gilt cut-outs on both faces, a cornice of gilt steps parted by dark
 * lines, and an iron rail; the upper two stand on a black strip besides. One half is drawn, x from 0 on: its east face, and the other as its mirror.
 */
import type { P2, Pen, Tone } from '../mmw/armor-mesh.js';
import { section } from '../mmw/armor-mesh.js';
import { BLACK, flower, GILT, HOLLOW, inlay, IRON, mark } from './choir-metal.js';

/** The friezes' half length. */
const REACH = 6.47;
/** A frieze's levels: its foot, the gilt moulding's, the black band's, the cornice's, the rail's and its top. */
type Levels = readonly [foot: number, gilt: number, band: number, cornice: number, rail: number, top: number];
const FRIEZES: readonly [low: Levels, mid: Levels, high: Levels] = [
  [4.42, 4.42, 4.56, 4.74, 4.985, 5.09], [7.71, 7.77, 7.84, 7.996, 8.262, 8.38], [10.59, 10.645, 10.71, 10.85, 11.045, 11.15],
];

/** A profile along the half's east face: `points` as [out from the screen's plane, height]. */
function along(pen: Pen, own: Tone, points: readonly P2[], crease = 40): void {
  pen.use(own);
  // It stands out to the right of travel: +Z going toward +X.
  pen.run([[0, 0], [REACH, 0]], 0, section(points, {}, false, crease));
}

/** The cornice's steps, from the band up: each gilt fascia between two shares of its height and how far it stands out; what is between two is a dark line. */
const STEPS: readonly (readonly [from: number, to: number, out: number])[] = [[0, 0.13, 0.13], [0.2, 0.28, 0.145], [0.41, 0.61, 0.175], [0.66, 0.7, 0.185], [0.74, 0.91, 0.215], [0.935, 1, 0.23]];

function frieze(pen: Pen, [foot, gilt, band, cornice, rail, top]: Levels): void {
  const c = (t: number): number => cornice + (rail - cornice) * t;
  const m = (t: number): number => gilt + (band - gilt) * t;
  if (gilt > foot) along(pen, BLACK, [[0, foot], [0.095, foot], [0.095, gilt]]);
  along(pen, GILT, [[gilt > foot ? 0.095 : 0, gilt], [0.115, gilt], [0.135, m(0.3)], [0.13, m(0.55)]]);
  along(pen, HOLLOW, [[0.13, m(0.55)], [0.125, m(0.62)]]);
  along(pen, GILT, [[0.125, m(0.62)], [0.15, m(0.75)], [0.15, band], [0.1, band]]);
  along(pen, BLACK, [[0.1, band], [0.1, cornice]]);
  STEPS.forEach(([from, to, out], k) => {
    const [, last = 0, inner = 0.1] = STEPS[k - 1] ?? [];
    along(pen, k === 0 ? GILT : HOLLOW, [[k === 0 ? 0.1 : inner, c(last)], [out, c(from)]]);
    along(pen, GILT, [[out, c(from)], [out + 0.004, c(to)]]);
  });
  along(pen, IRON, [[0.234, rail], [0.12, rail], [0.12, top], [0, top]]);
}
/** A frieze's end. */
function ends(pen: Pen, [, gilt, band, cornice, rail, top]: Levels): void {
  const cap = (own: Tone, y0: number, y1: number, z: number): void => { pen.use(own).face([[REACH, y0, z], [REACH, y0, -z], [REACH, y1, -z], [REACH, y1, z]]); };
  cap(GILT, gilt, band, 0.14);
  cap(GILT, cornice, rail, 0.2);
  cap(BLACK, band, cornice, 0.1);
  cap(BLACK, rail, top, 0.12);
}

/** The lowest frieze's acanthus scroll, in units of 1/856 m (one pixel of a crop of #29 at four times its full size), from its volute out to its leaf's tip. */
const ACANTHUS = outline(856, [15, 10, 22, -25, 50, -52, 98, -62, 150, -50, 200, -28, 235, -15, 285, -22, 308, -20, 285, 5, 330, 12, 358, -5, 364, 12, 345, 45, 300, 50, 265, 68, 235, 55, 205, 22, 178, 0, 160, 42, 140, 22, 128, -12, 100, -22, 70, -22, 47, 5, 45, 30, 58, 47, 75, 43, 80, 30, 90, 45, 85, 62, 58, 70, 28, 50]);
/** The middle frieze's: a small volute, a leaf and a larger volute turned the other way. */
const TENDRIL = outline(856, [50, 62, 16, 46, 12, 18, 36, -8, 84, -10, 96, -44, 116, -12, 140, 14, 170, 12, 174, -24, 158, -32, 146, -12, 136, -36, 162, -57, 194, -38, 200, 0, 186, 28, 158, 42, 110, 50, 88, 10, 42, 14, 38, 44, 60, 46]);
/** And its palmette, two leaves that curl away from a bud. */
const PALMETTE = outline(856, [-12, -60, 12, -60, 20, -35, 42, -8, 66, 12, 78, 0, 98, 6, 98, 30, 72, 44, 45, 38, 22, 12, 16, 40, 28, 62, -28, 62, -16, 40, -22, 12, -45, 38, -72, 44, -98, 30, -98, 6, -78, 0, -66, 12, -42, -8, -20, -35]);

function outline(units: number, flat: readonly number[]): P2[] {
  return Array.from({ length: flat.length / 2 }, (_, k): P2 => [(flat[2 * k] ?? 0) / units, (flat[2 * k + 1] ?? 0) / units]);
}

/** The friezes' gilt ornament on the east face, `z` out from the screen's plane. */
function ornament(pen: Pen, z: number): void {
  pen.use(GILT);
  const up = 0.018;
  const heart = ([, , band, cornice]: Levels): number => (band + cornice) / 2;
  const [low, mid, high] = [heart(FRIEZES[0]), heart(FRIEZES[1]), heart(FRIEZES[2])];
  // In the lowest, facing pairs over the three middle bays, and one scroll to each of the four beyond.
  inlay(pen, ACANTHUS, [[0.63, low, 1], [0.63, low, -1], [1.905, low, 1], [1.905, low, -1], [3.145, low, -1], [3.77, low, 1], [5.125, low, -1], [5.805, low, 1]], z);
  for (const x of [0, 1.31, 2.5, 3.45, 4.43, 5.46]) {
    flower(pen, x, low, 0.095, 4, up, z);
    flower(pen, x, low, 0.062, 5, 1.6 * up, z + up / 4, true);
  }
  const knots = [0, 1.295, 2.5, 3.45, 4.43, 5.46] as const;
  inlay(pen, PALMETTE, knots.map((x) => [x, mid, 1] as const), z);
  knots.forEach((x, k) => {
    const next = knots[k + 1] ?? REACH;
    const middle = (x + next) / 2;
    if (next - x > 1) inlay(pen, TENDRIL, [[middle, mid, 1], [middle, mid, -1]], z);
    else inlay(pen, TENDRIL, [[middle - 0.12, mid, 1]], z);
    for (const at of [x + 0.255, next - 0.255]) flower(pen, at, mid, 0.066, 8, 0.6 * up, z, true);
  });
  for (const x of [0, 1.31, 2.5, 3.45, 4.43, 5.46]) {
    mark(pen, x, high, 0.15, 0.08, z, true);
    for (const o of [-0.16, -0.125, 0.125, 0.16]) if (x + o > 0) mark(pen, x + o, high, 0.02, 0.09, z);
    flower(pen, x + 0.44, high, 0.055, 6, 0.6 * up, z, true);
    if (x < 2) flower(pen, x + 0.87, high, 0.055, 6, 0.6 * up, z, true);
  }
  for (let x = 0.035; x < REACH; x += 0.07) mark(pen, x, FRIEZES[2][3] - 0.012, 0.038, 0.022, z);
}

export function friezes(pen: Pen): void {
  pen.twin(() => {
    for (const levels of FRIEZES) frieze(pen, levels);
    ornament(pen, 0.104);
  }, 'z');
  for (const levels of FRIEZES) ends(pen, levels);
}
